const test = require('node:test');
const assert = require('node:assert/strict');
const { ObjectId } = require('mongoose').Types;
const UserSkill = require('../src/modules/skills/userSkill.model');
const { applyGitHubScore } = require('../src/modules/skills/githubScore');
const { getSkillExplanation } = require('../src/modules/skills/skill.explainability');

const record = () => new UserSkill({ userId: new ObjectId(), skillId: new ObjectId() });
const sample = { usageCount: 3, filesAnalyzed: 1 };

test('profile and single repository agree on advanced depth and repository links', async () => {
  for (const repo of ['app', undefined]) {
    const skill = record();
    const data = repo ? { depth: 3 } : { maxDepth: 3, repos: ['app'] };
    applyGitHubScore(skill, true, { ...sample, ...data }, 'dev', repo);
    await skill.validate();
    assert.equal(skill.score, 82);
    assert.deepEqual(skill.evidence[1].metadata.repos, ['dev/app']);
  }
});

test('rescanning refreshes GitHub data and retains other evidence', async () => {
  const skill = record();
  skill.evidence.push({ source: 'challenge', rawScore: 91 });
  applyGitHubScore(skill, false, { ...sample, depth: 1 }, 'dev', 'app');
  assert.equal(skill.score, 27);
  skill.lastEvaluatedAt = new Date(0);
  applyGitHubScore(skill, true, undefined, 'dev');
  await skill.validate();
  assert.equal(skill.score, 20);
  assert.ok(skill.lastEvaluatedAt.getTime() > 0);
  assert.equal(skill.evidence.length, 3);
  assert.equal(skill.evidence[0].rawScore, 91);
  assert.deepEqual(skill.evidence[2].metadata.repos, []);
});

test('explanation distinguishes weighted scores from legacy averages', async t => {
  const skill = record();
  applyGitHubScore(skill, true, { ...sample, depth: 2 }, 'dev', 'app');
  t.mock.method(UserSkill, 'findOne', () => ({ populate: () => skill }));
  const result = await getSkillExplanation();
  assert.deepEqual(result.breakdown.map(b => [b.value, b.weight]),
    [[100, '20%'], [40, '30%'], [60, '50%']]);
  skill.evidence[1].metadata = {};
  const legacy = await getSkillExplanation();
  assert.match(legacy.breakdown[1].description, /new analysis/);
});
