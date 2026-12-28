const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const target = require('../src/modules/jobs/githubTarget');
const provider = require('../src/providers/github.provider');
const queue = require('../src/jobs/queue');
const jobs = require('../src/modules/jobs/analysis.service');
const Job = require('../src/modules/jobs/analysisJob.model');
const Score = require('../src/modules/users/careerScore.model');
const User = require('../src/modules/users/user.model');
const Skill = require('../src/modules/skills/skill.model');
const UserSkill = require('../src/modules/skills/userSkill.model');
const { processAnalysisJob } = require('../src/jobs/processors/analysis.processor');

test('normalize public GitHub targets and reject unsupported paths before enqueue', async () => {
  assert.equal(target('dev').username, 'dev');
  assert.equal(target('https://github.com/dev/').specificRepo, undefined);
  assert.equal(target('dev/app.git').specificRepo, 'app');
  assert.equal(target('https://github.com/dev/app/?tab=readme').specificRepo, 'app');
  for (const input of ['bad name', 'https://example.org/dev/app', 'dev/app/tree/main', 'dev/..']) {
    await assert.rejects(jobs.createAnalysisJob('dev', input), { statusCode: 400 });
  }
});

test('a temporary GitHub error retries the read once', async t => {
  let calls = 0;
  t.mock.method(provider.api, 'get', async () => {
    if (++calls === 1) throw new Error('timeout');
    return { data: [{ name: 'app' }] };
  });
  assert.equal((await provider.fetchUserRepos('dev'))[0].name, 'app');
  assert.equal(calls, 2);
});

test('failed and empty scans preserve previous results and status is owner scoped', {
  skip: !process.env.ASSESSMENT_TEST_URI
}, async t => {
  const dbName = 'test_scan_' + new mongoose.Types.ObjectId();
  await mongoose.connect(process.env.ASSESSMENT_TEST_URI, { dbName });
  t.after(async () => {
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const user = await User.create({ email: 'dev@example.org', targetRole: 'Web' });
  const skill = await Skill.create({ name: 'React', normalizedAliases: ['react'], category: 'Frontend' });
  await UserSkill.create({ userId: user.id, skillId: skill.id, score: 77 });
  await Score.create({ userId: user.id, score: 456, history: [{ score: 456 }] });
  let mode;
  const calls = [];
  const blob = text => ({ data: { content: Buffer.from(text).toString('base64'), encoding: 'base64' } });
  t.mock.method(provider.api, 'get', async path => {
    calls.push(path);
    if (path.startsWith('/users/')) return { data: [{ name: 'app', default_branch: 'main' }] };
    if (path.includes('/git/trees/')) return { data: { truncated: mode === 'truncated', tree: [
      { type: 'blob', path: 'package.json', sha: 'manifest' },
      { type: 'blob', path: 'src/App.jsx', sha: 'source' }
    ] } };
    if (path.endsWith('/manifest')) return blob('{"dependencies":{"react":"18"}}');
    if (path.endsWith('/source')) {
      if (mode === 'missing' || mode === 'limited') throw { response: { status: mode === 'missing' ? 404 : 429 } };
      return blob(mode === 'empty' ? 'function (' : "import {useState} from 'react'; useState(1);");
    }
    throw new Error('Unexpected path');
  });
  for (mode of ['truncated', 'missing', 'limited', 'empty', 'success']) {
    calls.length = 0;
    const job = await jobs.createAnalysisJob(user.id, 'dev');
    await assert.rejects(jobs.getJobStatus(job.id, new mongoose.Types.ObjectId()), { statusCode: 404 });
    await processAnalysisJob(await queue.claimNext());
    const status = await jobs.getJobStatus(job.id, user.id);
    const score = await Score.findOne({ userId: user.id });
    if (mode !== 'success') {
      assert.equal(status.status, 'failed');
      assert.equal(score.score, 456);
      assert.equal(score.history.length, 1);
      assert.equal((await UserSkill.findOne({ userId: user.id })).score, 77);
    } else {
      assert.equal(status.status, 'completed', status.error);
      assert.equal(status.metadata.repoCount, 1);
      assert.equal(score.history.length, 2);
      assert.equal(calls.length, 4);
      assert.equal(new Set(calls).size, 4);
    }
  }
  // Re-run with immutable blob IDs, then remove the manifest and replace the source.
  const reads = [];
  let changed = false;
  const sha = char => char.repeat(40);
  provider.api.get.mock.mockImplementation(async path => {
    reads.push(path);
    if (path.startsWith('/users/')) return { data: [{ name: 'app', default_branch: 'main' }] };
    if (path.includes('/git/trees/')) return { data: { tree: changed
      ? [{ type: 'blob', path: 'src/App.jsx', sha: sha('c') }]
      : [{ type: 'blob', path: 'package.json', sha: sha('a') },
         { type: 'blob', path: 'src/App.jsx', sha: sha('b') }] } };
    if (path.endsWith(sha('a'))) return blob('{"dependencies":{"react":"18"}}');
    if (path.endsWith(sha('b'))) return blob("import {useState} from 'react'; useState(1);");
    if (path.endsWith(sha('c'))) return blob('export default 42;');
    throw new Error('Unexpected path');
  });
  for (const expected of [4, 2, 3]) {
    changed = expected === 3;
    reads.length = 0;
    const job = await jobs.createAnalysisJob(user.id, 'dev');
    await processAnalysisJob(await queue.claimNext());
    assert.equal((await jobs.getJobStatus(job.id, user.id)).status, 'completed');
    assert.equal(reads.length, expected);
    const state = await require('../src/modules/users/career.service').getCareerState(user.id, { includeRecommendations: false });
    assert.equal(state.analysisMetadata.eligible, 1);
    if (expected === 2) assert.deepEqual(state.analysisMetadata.change, { points: 0, added: 0, removed: 0 });
    if (changed) assert.equal(state.analysisMetadata.change.removed, 1);
    const result = await UserSkill.findOne({ userId: user.id });
    if (changed) {
      assert.equal(result.score, null);
      assert.equal(result.evidence.length, 0);
    } else {
      assert.ok(result.score > 0);
      assert.equal(result.evidence.length, 2);
      const proof = result.evidence[1].metadata.locations[0];
      assert.equal(proof.url, 'https://github.com/dev/app/blob/HEAD/src/App.jsx#L1');
      assert.equal(proof.sha, sha('b'));
    }
  }
});

test('malformed scan requests return JSON validation errors using the installed Zod version', async t => {
  const express = require('express');
  const app = express();
  app.use(express.json(), require('../src/modules/jobs/analysis.routes'), require('../src/core/errorHandler'));
  const server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  for (const [path, options] of [['/run', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } }],
    ['/status/invalid', {}]]) {
    const response = await fetch(base + path, options);
    assert.equal(response.status, 400);
    assert.match((await response.json()).message, /Validation failed/);
  }
});
