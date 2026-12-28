const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const express = require('express');
const evaluate = require('../src/modules/skills/resume');
const { signAccessToken } = require('../src/shared/utils/jwt');
const User = require('../src/modules/users/user.model');
const Skill = require('../src/modules/skills/skill.model');
const Job = require('../src/modules/jobs/jobRequirement.model');
const UserSkill = require('../src/modules/skills/userSkill.model');
const routes = require('../src/modules/skills/skill.routes');

const text = 'Private Example\nSkills\nReact\nExperience\nBuilt interactive dashboards for 200 customers. Reduced load time by 40%.';
test('resume report contains seven dimensions and role gaps without raw text', () => {
  const report = evaluate(text, ['React', 'MongoDB']);
  assert.equal(Object.keys(report.scores).length, 7);
  assert.deepEqual(report.missingKeywords, ['MongoDB']);
  assert.deepEqual(evaluate("Reactive systems", ["React"]).missingKeywords, ["React"]);
  assert.ok(!JSON.stringify(report).includes('Private Example'));
  assert.ok(report.finalScore > 0 && report.finalScore <= 100);
});

test('assessment routes isolate results and preserve GitHub scores', {
  skip: !process.env.ASSESSMENT_TEST_URI
}, async t => {
  const dbName = 'test_assessment_' + new mongoose.Types.ObjectId();
  await mongoose.connect(process.env.ASSESSMENT_TEST_URI, { dbName });
  t.after(async () => {
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  const user = await User.create({ email: 'one@example.org', targetRole: 'Developer' });
  const other = await User.create({ email: 'two@example.org' });
  const skill = await Skill.create({ name: 'React', category: 'Frontend' });
  await Job.create({ role: 'Developer', requiredSkills: [{ skillId: skill.id }] });
  await UserSkill.create({ userId: user.id, skillId: skill.id, score: 61,
    evidence: [{ source: 'code_patterns', rawScore: 51, metadata: { bindingChecked: true } }] });
  const app = express();
  app.use(express.json(), routes);
  const server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  function request(account, path = '', body) {
    return fetch('http://127.0.0.1:' + server.address().port + '/assessments' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json',
        Authorization: account ? 'Bearer ' + signAccessToken({ id: account.id }) : '' },
      body: JSON.stringify(body)
    });
  }
  assert.equal((await request(null)).status, 401);
  assert.equal((await request(user, '/resume', { text: 'short' })).status, 400);
  assert.equal((await request(user, '/quiz/react', { answers: [0] })).status, 400);
  assert.equal((await request(user, '/quiz/constructor', { answers: [] })).status, 404);
  assert.equal((await request(user, '/resume', { text })).status, 200);
  assert.equal((await request(user, '/quiz/react', { answers: [1,0,2] })).status, 200);
  const saved = await (await request(user)).json();
  assert.equal(saved.resume.role, 'Developer');
  assert.equal(saved.quizzes[0].score, 100);
  assert.equal(saved.quizzes[0].github, 61);
  assert.deepEqual(Object.keys(saved.quizzes[0].questions[0]), ['prompt','options']);
  const post = { text: 'React required, preferred: Docker' };
  const match = await (await request(user, '/match', post)).json();
  assert.equal(match.covered, 1);
  assert.equal(match.rows[0].mentioned, true);
  assert.equal(match.rows[0].github, 61);
  assert.equal(match.rows[1].priority, 'Preferred');
  const corrected = await (await request(user, '/match', { ...post, excludeCode: ['React'] })).json();
  assert.equal(corrected.rows[0].code, false);
  assert.equal(corrected.rows[0].status, 'Practice quiz only');
  assert.equal(corrected.rows[0].github, null);
  assert.equal((await (await request(user, '/match', post)).json()).rows[0].code, true);
  const unscored = await (await request(other, '/match', post)).json();
  assert.equal(unscored.covered, 0);
  assert.equal(unscored.rows[0].mentioned, null);
  assert.equal((await request(null, '/match', post)).status, 401);
  assert.equal((await request(user, '/match', { text: ' ' })).status, 400);
  const separate = await (await request(other)).json();
  assert.equal(separate.resume, undefined);
  assert.equal(separate.quizzes[0].score, undefined);
});

test('resume review and job comparison agree on aliases and ordinary English', () => {
  const { compare } = require('../src/modules/skills/jobMatch');
  const targets = ['React', 'Node.js', 'Express', 'MongoDB', 'REST'];
  const report = evaluate('Built APIs using NodeJS and Mongo. React to feedback, express ideas to the rest of the team.', targets);
  assert.deepEqual(report.skills, ['Node.js', 'MongoDB']);
  assert.deepEqual(report.missingKeywords, ['React', 'Express', 'REST']);
  const match = compare(targets.join(', '), report, {}, []);
  assert.deepEqual(match.rows.filter(r => !r.mentioned).map(r => r.name), report.missingKeywords);
  assert.deepEqual(evaluate('ReactJS ExpressJS REST APIs', targets).missingKeywords, ['Node.js', 'MongoDB']);
});
