const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const express = require('express');
const User = require('../src/modules/users/user.model');
const Skill = require('../src/modules/skills/skill.model');
const Record = require('../src/modules/skills/userSkill.model');
const auth = require('../src/modules/auth/auth.service');
const hiring = require('../src/modules/hiring');

test('role changes, consent, tenant boundaries and confidential guides', { skip: !process.env.ASSESSMENT_TEST_URI }, async t => {
  await mongoose.connect(process.env.ASSESSMENT_TEST_URI, { dbName: 'hiring_' + new mongoose.Types.ObjectId() });
  t.after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
  const app = express().use(express.json()).use(hiring).use(require('../src/core/errorHandler'));
  const password = 'password123';
  const create = name => auth.register(name+'@example.org', password);
  const login = account => auth.login(account.user.email, password);
  const call = (account, method, path, data) => request(app)[method](path)
    .set('Authorization', 'Bearer '+account.accessToken).send(data);
  const student = await create('student');
  const admin = await create('admin');
  await User.updateOne({ _id: admin.user.id }, { accessRole: 'admin', $inc: { sessionVersion: 1 } });
  const manager = await login(admin);
  const approve = async (name, organization) => {
    const account = await create(name);
    const second = await login(account);
    const path = '/admin/' + account.user.id;
    const form = { company: 'Acme', website: 'https://example.org', evidence: 'Work directory' };
    await call(account,'post','/request',{ ...form, accessRole:'admin' }).expect(400);
    await call(account,'post','/request',form).expect(201);
    await call(account,'post',path,{ action:'approve' }).expect(403);
    await call(manager,'post',path,{ action:'approve', organization }).expect(400);
    await call(manager,'post',path,{ action:'approve', organization, verified:true }).expect(204);
    for (const session of [account, second]) {
      await call(session,'get','/session').expect(401);
      await assert.rejects(auth.refresh(session.refreshToken));
    }
    return login(account);
  };
  const recruiter = await approve('hr','acme');
  const peer = await approve('peer','acme');
  const stranger = await approve('other','other');
  const { body: job } = await call(recruiter,'post','/jobs',{ title:'Developer', description:'Required skills: React, TypeScript' }).expect(201);
  const invite = { email:student.user.email, job:job._id };
  await call(stranger,'post','/invite',invite).expect(404);
  await call(recruiter,'post','/invite',invite).expect(201);
  const skill = await Skill.create({ name:'React', category:'Frontend' });
  await Record.create({ userId:student.user.id, skillId:skill.id, evidence:[{ source:'code_patterns', rawScore:80,
    metadata:{ bindingChecked:true, locations:[{ file:'App.jsx', pattern:'useState', line:3,
      url:'https://github.com/sample/demo/blob/HEAD/App.jsx#L3' }] } }] });
  const { body } = await call(student,'get','/candidate').expect(200);
  const key = body.projects[0].key;
  const review = body.invites[0]._id;
  const path = '/review/'+review;
  await call(recruiter,'post',path).expect(404);
  await call(student,'post','/candidate/'+review,{ action:'share', key }).expect(204);
  for (const [person, code] of [[student,403],[manager,403],[peer,404],[stranger,404]]) {
    await call(person,'post',path).expect(code);
  }
  const report = (await call(recruiter,'post',path).expect(200)).body;
  assert.equal(report.guide.questions.length,7);
  assert.match(report.guide.questions[0].question,/App.jsx:3/);
  const notes = Array(7).fill({ rating:'Partial', note:'confidential' });
  await call(recruiter,'put',path,notes).expect(204);
  const privateView = await call(student,'get','/candidate').expect(200);
  assert.doesNotMatch(privateView.text,/confidential|rubric|questions|guide|notes/);
  await call(student,'post','/candidate/'+review,{ action:'withdraw' }).expect(204);
  await call(recruiter,'post',path).expect(404);
  const saved = await mongoose.model('HiringReview').findById(review).lean();
  assert.ok(!saved.guide && !saved.project && !saved.notes);
  await call(manager,'post','/admin/'+recruiter.user.id,{action:'revoke'}).expect(204);
  await call(recruiter,'get','/workspace').expect(401);
  await assert.rejects(auth.refresh(recruiter.refreshToken));
  await call(await login(recruiter),'get','/workspace').expect(403);
});

test('guide prioritizes required skills, adjusts questions by pattern and works offline', async () => {
  const { buildGuide } = require('../src/modules/hiring/guide');
  const job = { title:'Frontend', description:'React required', skills:[{ name:'React', priority:'Required' }] };
  const effect = { skill:'React', pattern:'useEffect', file:'Page.jsx', line:27 };
  const project = { sources:[effect] };
  const offline = await buildGuide(job, project, async () => null);
  assert.match(offline.questions[1].question,/effect/);
  assert.match(offline.questions[6].question,/unmounting/);
  assert.equal(offline.method,'Requirement matching');
  const ranked = await buildGuide(job,{ sources:[{skill:'Express',pattern:'Route'}, effect] },
    async () => async () => [[1],[1],[0]]);
  assert.equal(ranked.questions[0].source.skill,'React');
  assert.match(ranked.questions[1].question,/middleware chain/);
  assert.match(ranked.method,/MiniLM/);
});
