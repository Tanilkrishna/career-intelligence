const test = require('node:test');
const assert = require('node:assert/strict');
const provider = require('../src/providers/github.provider');
const analysis = require('../src/services/codeAnalysis.service');
const { roleScore, targetFor } = require('../src/modules/skills/roleScore');
const weeklyPlan = require('../src/modules/skills/weeklyPlan');
const { compare } = require('../src/modules/skills/jobMatch');

for (const [label, source, express, mongoose] of [
  ['aliased Express factory and route', "import server from 'express'; const app=server(); app.get('/',handler)", 2, 0],
  ['named Router and middleware', "const {Router: R}=require('express');const api=R();api.use(auth)", 2, 0],
  ['ESM schema and hook', "import {Schema as S} from 'mongoose';const s=new S({});s.pre('save',validate)", 0, 2],
  ['aggregation on model instance', "const db=require('mongoose');const M=db.model('Book', schema); M.aggregate([])", 0, 2],
  ['comments and strings', "//express.Router()\n const sample='new mongoose.Schema({})'", 0, 0],
  ['unrelated APIs', "other.aggregate([]); lib.pre('save',cb); require('./controllers'); app.use(next)", 0, 0],
  ['shadowed import', "import express from 'express'; function f(express){express.Router()}", 0, 0],
  ['reassigned identifier', "let db=require('mongoose');db=other;new db.Schema({})", 0, 0],
  ['malformed syntax', "new mongoose.Schema(;", 0, 0]
]) {
  test(label, async t => {
    t.mock.method(provider, 'fetchRepoTree', async () => [{ type: 'blob', path: 'src/latest.ts' }]);
    t.mock.method(provider, 'fetchFileContent', async () => source);
    const data = await analysis.getRepoEvidence('dev', 'app');
    assert.equal(data.express.usageCount, express);
    assert.equal(data.mongoose.usageCount, mongoose);
    assert.equal(data.sample.parsedFiles, Number(label !== 'malformed syntax'));
    assert.equal(data.express.bindingChecked, true);
    assert.equal(data.mongoose.bindingChecked, true);
  });
}

test('role scoring respects weights, missing evidence and experience targets', () => {
  const a = { skillId: 'A', targetScore: 80, weight: 3, priority: 'Mandatory' };
  const b = { ...a, skillId: 'B', weight: 1 };
  const samples = [{ skillId: 'A', score: 40 }, { skillId: 'irrelevant', score: 100 }];
  assert.equal(targetFor(a, 'Beginner'), 64);
  assert.deepEqual(roleScore([a, b], samples), { coreScore: 225, depthBonus: 90 });
  assert.deepEqual(roleScore([], samples), { coreScore: 0, depthBonus: 0 });
  assert.equal(roleScore([{ ...a, priority: 'Preferred' }], samples).coreScore, 300);
  assert.equal(roleScore([a], [{ skillId: 'A', score: 100 }]).coreScore, 600);
});

test('recommendation matches evidence instead of always assigning a tutorial', () => {
  const skill = { skillId: { name: 'Express' }, evidence: [{ source: 'code_patterns', rawScore: 60 }] };
  const plan = () => weeklyPlan(compare('Express', {}, { Express: 33 }, [skill]).rows, 30);
  assert.match(plan()[0].task, /Rescan/);
  skill.evidence[0].metadata = { bindingChecked: true };
  assert.match(plan()[0].task, /missed quiz/);
});

test('MongoDB project lifecycle cannot award unverified points', {
  skip: !process.env.ASSESSMENT_TEST_URI
}, async t => {
  const db = require('mongoose');
  const service = require('../src/modules/users/career.service');
  const User = require('../src/modules/users/user.model');
  const Score = require('../src/modules/users/careerScore.model');
  const Job = require('../src/modules/jobs/jobRequirement.model');
  const Project = require('../src/modules/projects/project.model');
  const Skill = require('../src/modules/skills/skill.model');
  const ai = require('../src/services/ai.service');
  t.mock.method(ai, 'generateProjectEnrichment', async (_, project) => project);
  const dbName = 'test_quality_' + new db.Types.ObjectId();
  await db.connect(process.env.ASSESSMENT_TEST_URI, { dbName, monitorCommands: true });
  t.after(async () => {
    if (db.connection.name === dbName) await db.connection.dropDatabase();
    await db.disconnect();
  });
  const user = await User.create({ email: 'review@example.org', targetRole: 'Developer' });
  const skill = await Skill.create({ name: 'Express', category: 'Backend' });
  await Job.create({ role: user.targetRole, requiredSkills: [
    { skillId: skill.id, priority: 'Mandatory', weight: 5, targetScore: 70 }
  ] });
  const template = { title: 'Routes', difficulty: 'Beginner', difficultyScore: 20,
    description: 'Test an API', requirements: ['Test GET'], targetSkillIds: [skill.id] };
  await Project.create(template, { ...template, title: 'Unrelated', targetSkillIds: [] });
  await Score.create({ userId: user.id, score: 230, history: [{ score: 230, filesAnalyzed: 2 }] });
  const reads = [];
  const track = event => {
    if (event.commandName === 'find') reads.push(event.command.find);
  };
  db.connection.getClient().on('commandStarted', track);
  const state = await service.getCareerState(user.id);
  assert.ok(reads.length <= 8, reads.join(', '));
  reads.length = 0;
  const overview = await service.getCareerState(user.id, { includeRecommendations: false });
  db.connection.getClient().off('commandStarted', track);
  assert.ok(reads.length <= 6, reads.join(', '));
  assert.equal(reads.includes(Project.collection.name), false);
  assert.deepEqual(overview, { ...state, recommendations: [] });
  assert.equal(state.analysisMetadata.filesAnalyzed, 2);
  assert.equal(state.recommendations.length, 1);
  const rec = state.recommendations[0];
  assert.deepEqual(rec.matchedSkills, ['Express']);
  const project = await service.startProject(user.id, { ...rec, predictedGain: 900, verificationResults: { verified: true } });
  assert.equal(project.verificationResults.verified, false);
  assert.equal((await service.getRecommendations(user.id)).length, 0);
  const submit = () => service.submitProject(user.id, project.id, 'https://github.com/example/app');
  await assert.rejects(submit(), /remaining/);
  for (let i = 0; i < 3; i++) await service.toggleProjectTask(user.id, project.id, project.tasks[0].id);
  const result = await submit();
  assert.equal(result.project.verificationResults.verified, false);
  assert.equal(result.gain, 0);
  await assert.rejects(submit());
  const after = await Score.findOne({ userId: user.id });
  assert.equal(after.score, 230);
  assert.equal(after.history.length, 1);
});

test('file sampling reaches models and routes beyond a large config folder within eight reads', async t => {
  const paths = [...Array.from({ length: 15 }, (_, i) => 'src/config/c' + i + '.js'),
    'src/routes/books.js', 'src/models/index.js', 'src/models/book.model.js',
    'src/components/Header.jsx', 'src/app.js', 'tests/routes/fake.js', 'src/models/fake.test.js'];
  const reads = [];
  t.mock.method(provider, 'fetchRepoTree', async () => paths.map(path => ({ type: 'blob', path })));
  t.mock.method(provider, 'fetchFileContent', async (_, repo, path) => {
    reads.push(path);
    return 'export default 1;';
  });
  await analysis.getRepoEvidence('dev', 'app');
  assert.equal(reads.length, 8);
  assert.equal(new Set(reads).size, 8);
  for (const path of ['src/models/book.model.js', 'src/components/Header.jsx', 'src/routes/books.js', 'src/app.js']) {
    assert.ok(reads.includes(path));
  }
  assert.ok(!reads.some(path => path.includes('fake')));
  const first = reads.splice(0);
  paths.reverse();
  await analysis.getRepoEvidence('dev', 'app');
  assert.deepEqual(reads, first);
});
