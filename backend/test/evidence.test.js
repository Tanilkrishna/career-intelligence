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
