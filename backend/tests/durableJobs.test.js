const test = require('node:test');
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const db = require('mongoose');
const queue = require('../src/jobs/queue');
const jobs = require('../src/modules/jobs/analysis.service');
const Job = require('../src/modules/jobs/analysisJob.model');
const Score = require('../src/modules/users/careerScore.model');
const User = require('../src/modules/users/user.model');
const { processAnalysisJob } = require('../src/jobs/processors/analysis.processor');

const options = {skip: !require('./database').enabled};
let close;
test.before(async()=>{
  if(options.skip)return;
  close=await require('./database').setup();
  await queue.initialize();
});
test.after(async()=>{if(close)await close()});

async function expire(id) {
  await Job.updateOne({ _id: id }, { $set: { leaseUntil: new Date(0) } });
}

test('two workers serialize one account, allow another and fence expired claims', options, async () => {
  const a = new db.Types.ObjectId();
  const b = new db.Types.ObjectId();
  await User.create([{_id:a,email:'a@example.org'}, {_id:b,email:'b@example.org'}]);
  const first = await jobs.createAnalysisJob(a, 'https://github.com/dev/app.git?tab=readme');
  const second = await jobs.createAnalysisJob(a, 'dev/next');
  assert.equal(first.target, undefined);
  const claims = (await Promise.all([queue.claimNext(), queue.claimNext()])).filter(Boolean);
  assert.equal(claims.length, 1);
  const [claim] = claims;
  assert.equal(String(claim._id), first.id);
  assert.equal(claim.target, 'dev/app');
  const visible = (await jobs.getJobStatus(first.id, a)).toJSON();
  for (const key of ['leaseToken','leaseUntil','attempts','target']) assert.equal(visible[key], undefined);
  const other = await jobs.createAnalysisJob(b, 'dev/public');
  const concurrent = await queue.claimNext();
  assert.equal(String(concurrent._id), other.id);
  await queue.update(concurrent, { status: 'completed' });
  assert.equal(await queue.claimNext(), null);
  await expire(first.id);
  const recovery = await queue.claimNext();
  assert.equal(recovery.attempts, 2);
  assert.notEqual(recovery.leaseToken, claim.leaseToken);
  await assert.rejects(queue.update(claim, { status: 'failed' }), queue.LostLease);
  await queue.update(recovery, { status: 'completed' });
  assert.equal((await Job.findById(first.id).select('+target')).target, undefined);
  const next = await queue.claimNext();
  assert.equal(String(next._id), second.id);
  await queue.update(next, { status: 'completed' });
});

test('recover after a worker exits between score commit and job completion', options, async () => {
  const user = await User.create({ email: 'durable@example.org', targetRole: 'Developer' });
  const job = await jobs.createAnalysisJob(user.id, 'dev/app');
  const script = `
    const db = require('mongoose');
    const queue = require('./src/jobs/queue');
    const provider = require('./src/providers/github.provider');
    const { processAnalysisJob } = require('./src/jobs/processors/analysis.processor');
    provider.fetchRepoTree = async () => [{ type: 'blob', path: 'index.js' }];
    provider.fetchFileContent = async () => "import express from 'express'; express();";
    const update = queue.update;
    queue.update = (claim, fields) => {
      if (fields?.status === 'completed') process.exit(42);
      return update(claim, fields);
    };
    (async () => {
      if(process.env.QUEUE_PG){
        db.set('autoCreate',false);
        db.set('autoIndex',false);
        await require('./src/db/postgres').connect(process.env.QUEUE_PG);
      } else await db.connect(process.env.ASSESSMENT_TEST_URI, { dbName: process.env.QUEUE_DB });
      await processAnalysisJob(await queue.claimNext());
      process.exit(1);
    })().catch(error => { console.error(error); process.exit(2); });
  `;
  await assert.rejects(promisify(execFile)(process.execPath, ['-e', script], {
    cwd: require('node:path').resolve(__dirname, '..'), timeout: 20000,
    env: { ...process.env, QUEUE_DB: close.nameOfDatabase, QUEUE_PG: close.url }
  }), { code: 42 });
  assert.equal((await Job.findById(job.id)).status, 'running');
  assert.equal(await queue.claimNext(), null);
  await expire(job.id);
  const reclaimed = await queue.claimNext();
  assert.equal(reclaimed.attempts, 2);
  await processAnalysisJob(reclaimed);
  const finished = await jobs.getJobStatus(job.id, user.id);
  assert.equal(finished.status, 'completed');
  assert.equal(finished.metadata.totalPatterns, 1);
  const score = await Score.findOne({ userId: user.id });
  assert.equal(score.history.length, 1);
  assert.equal(score.history[0].id, job.id);
  assert.equal(await queue.claimNext(), null);
});

test('retry limit releases the account after repeated interruptions', options, async () => {
  const id = (await User.create({email:'retry@example.org'}))._id;
  const job = await jobs.createAnalysisJob(id, 'dev');
  for (let i = 1; i <= 3; i++) {
    assert.equal((await queue.claimNext()).attempts, i);
    await expire(job.id);
  }
  await processAnalysisJob(await queue.claimNext());
  const result = await jobs.getJobStatus(job.id, id);
  assert.equal(result.status, 'failed');
  assert.match(result.error, /interrupted/);
  assert.equal(await queue.claimNext(), null);
});
