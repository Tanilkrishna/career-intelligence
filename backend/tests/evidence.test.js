const { indexDependencies, scoreEvidence } = require('../src/services/evidence');
const test = require('node:test');
const assert = require('node:assert/strict');

test('exact aliases and package boundaries', () => {
  const has = indexDependencies(['preact', '@types/react', 'JavaScript', 'pg']);
  assert.equal(has({ name: 'React' }), false);
  assert.equal(has({ name: 'Java' }), false);
  assert.equal(has({ name: 'PostgreSQL', aliases: ['PG'] }), true);
});

test('demonstration required and bounded', () => {
  assert.equal(scoreEvidence(true).score, 0);
  assert.equal(scoreEvidence(true, { usageCount: 0, depth: 3 }).score, 0);
  const sample = { usageCount: 100, filesAnalyzed: 1, depth: 3 };
  assert.equal(scoreEvidence(false, sample).score, 80);
  assert.equal(scoreEvidence(true, sample).score, 100);
  assert.equal(scoreEvidence(true, { ...sample, depth: undefined, maxDepth: 3 }).score, 100);
});

test('Node runtime calls require a bound built-in API', async t => {
  const provider = require('../src/providers/github.provider');
  const analysis = require('../src/services/codeAnalysis.service');
  const files = [
    "import {createServer as start} from 'node:http'; start(() => {});",
    "const fs = require('fs'); fs.readFile('a', cb);",
    "import {readFile} from 'node:fs/promises'; function f(readFile){ readFile('x') }",
    "const http = require('my-http'); http.createServer();",
    "const text = 'fs.readFile()'; // http.createServer()"
  ];
  t.mock.method(provider, 'fetchFileContent', async (_, __, path) => files[Number(path[0])]);
  const tree = files.map((_, i) => ({ path: i + '.js', type: 'blob' }));
  const data = await analysis.getRepoEvidence('dev', 'demo', tree);
  assert.equal(data.sample.eligible, files.length);
  assert.equal(data.nodejs.usageCount, 2);
  assert.deepEqual(data.nodejs.proofs.map(p => p.file), ['0.js','1.js']);
});

test('unsupported languages remain visible without inventing proficiency', () => {
  const { compare } = require('../src/modules/skills/jobMatch');
  const report = compare('Required: Python, C++, C#, Go, Rust', {}, {}, []);
  assert.equal(report.rows.length, 5);
  assert.equal(report.covered, 0);
  for (const row of report.rows) assert.equal(row.scanStatus, 'Outside scanner coverage');
});

test('all onboarding roles have measurable seeded requirements', () => {
  const roles = require('../scripts/data/jobRequirements');
  const { supported } = require('../src/services/evidence');
  for (const role of ['Frontend Engineer', 'Backend Engineer', 'Fullstack JavaScript Engineer']) {
    const definition = roles.find(r => r.role === role);
    assert.ok(definition.requiredSkills.some(s => supported.has(s.skillName) && s.priority === 'Mandatory'));
  }
});

test('labeled keyword fixtures cover near misses, punctuation and ordinary language', () => {
  const { extract } = require('../src/modules/skills/jobMatch');
  const negatives = [
    ['JavaScript','Java'], ['NoSQL','SQL'], ['MySQL','SQL'], ['PostgreSQL','SQL'],
    ['GitHub','Git'], ['GitLab','Git'], ['Django','Go'], ['Go to market','Go'],
    ['React to feedback','React'], ['Reactive','React'], ['Preact','React'],
    ['express yourself','Express'], ['expressions','Express'], ['rest of the team','REST'],
    ['interest','REST'], ['MongoDB','Mongoose'], ['Next.js','JavaScript'],
    ['Node.js','JavaScript'], ['Rustic','Rust'], ['Dockerfile','Docker'],
    ['TypeScript','JavaScript'], ['JavaScript','TypeScript'], ['GraphQL','SQL'],
    ['React Native','Java'], ['SCSS','CSS'], ['GitHub Actions','Git'],
    ['C#','C++'], ['C++','C#'], ['Amazon Web Services','Java'], ['RESTful','React']
  ];
  const positives = [
    ['ReactJS','React'], ['express.js','Express'], ['nodejs','Node.js'],
    ['Node.js','Node.js'], ['C++','C++'], ['C#','C#'], ['Golang','Go'],
    ['Rust','Rust'], ['Git / SQL','SQL'], ['Java','Java'], ['TypeScript','TypeScript'],
    ['React.js','React'], ['Mongo','MongoDB'], ['Postgres','PostgreSQL'],
    ['AWS','AWS'], ['RESTful APIs','REST'], ['Mongoose','Mongoose'], ['Python','Python']
  ];
  for (const [input, name] of negatives) assert.equal(extract(input).includes(name), false, input);
  for (const [input, name] of positives) assert.equal(extract(input).includes(name), true, input);
});
