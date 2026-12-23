const test = require('node:test');
const assert = require('node:assert/strict');
const { extract, requirements, compare } = require('../src/modules/skills/jobMatch');
const jwt = require('../src/shared/utils/jwt');

test('aliases, duplicate mentions and section priorities', () => {
  assert.deepEqual(extract('Node.js ReactJS next.js'), ['Node.js', 'React', 'Next.js']);
  assert.deepEqual(extract('Reactive JavaScript, NoSQL'), ['JavaScript']);
  assert.deepEqual(requirements('Preferred:\nDocker and MongoDB\nRequirements:\nDocker, NodeJS'), [
    { name: 'Docker', priority: 'Required' },
    { name: 'MongoDB', priority: 'Preferred' },
    { name: 'Node.js', priority: 'Required' }
  ]);
});

test('missing, low and positive evidence are distinct', () => {
  const report = compare('React, Node.js, Docker, MongoDB', { skills: ['Docker'] },
    { React: 0, MongoDB: 67 }, [
      { skillId: { name: 'React' }, score: 20, evidence: [{ source: 'dependency', rawScore: 100 }] },
      { skillId: { name: 'Node.js' }, score: 42, evidence: [{ source: 'code_patterns', rawScore: 60 }] }
    ]);
  assert.equal(report.covered, 2);
  const react = report.rows.find(r => r.name === 'React');
  assert.equal(react.quiz, 0);
  assert.equal(react.supported, false);
  const docker = report.rows.find(r => r.name === 'Docker');
  assert.equal(docker.mentioned, true);
  assert.equal(docker.github, null);
  assert.equal(docker.supported, false);
  assert.equal(compare('React', {}, {}, []).rows[0].mentioned, null);
});

test('access and refresh tokens cannot substitute for each other', () => {
  const access = jwt.signAccessToken({ id: 'test' });
  const refresh = jwt.signRefreshToken({ id: 'test' });
  assert.equal(jwt.verifyToken(access).id, 'test');
  assert.equal(jwt.verifyRefreshToken(refresh).id, 'test');
  assert.throws(() => jwt.verifyToken(refresh));
  assert.throws(() => jwt.verifyRefreshToken(access));
});

test('weekly plan prioritizes required gaps and respects study time', () => {
  const plan = require('../src/modules/skills/weeklyPlan');
  const rows = compare('Preferred: Docker\nRequired: React, Node.js', {}, { React: 100 }, []).rows;
  const week = plan(rows, 45);
  assert.equal(week.length, 7);
  assert.match(week[0].task, /Node.js/);
  assert.match(week[3].task, /Docker/);
  assert.ok(week.every(day => day.minutes === 45));
  assert.deepEqual(plan([], 10), []);
  assert.equal(plan(rows)[0].minutes, 30);
});

test('negative qualifications and perks do not inflate requirements', () => {
  assert.deepEqual(requirements('Required: React\nDocker is not required\nBenefits\nAWS credits\nPreferred: SQL'),
    [{ name: 'React', priority: 'Required' }, { name: 'SQL', priority: 'Preferred' }]);
});

test('mixed evidence and superseded React scans stay open', () => {
  const evidence = { source: 'code_patterns', rawScore: 100, metadata: {} };
  const skills = [{ skillId: { name: 'React' }, score: 80, evidence: [evidence] }];
  const match = quiz => compare('React', { skills: ['React'] }, quiz, skills).rows[0];
  assert.equal(match({}).status, 'Rescan needed');
  evidence.metadata.bindingChecked = true;
  assert.equal(match({ React: 33 }).supported, false);
  assert.equal(match({ React: 33 }).status, 'Mixed evidence');
  assert.equal(match({ React: 67 }).status, 'Code and quiz');
  assert.equal(match({}).status, 'Code pattern only');
});
