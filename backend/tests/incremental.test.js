const test = require('node:test');
const assert = require('node:assert/strict');
const { BlobResults } = require('../src/services/blobResults');
const provider = require('../src/providers/github.provider');
const service = require('../src/services/codeAnalysis.service');
const { applyGitHubScore, refreshMissingSkill } = require('../src/modules/skills/githubScore');

const file = (path, id) => ({ path, type: 'blob', sha: id.repeat(40) });

test('repeat scans reuse only current files, refresh changes and rebuild proof locations', async t => {
  const sources = {
    a: "import {useState} from 'react'; useState(0);",
    b: "import express from 'express'; const app = express();",
    c: "import {useMemo} from 'react'; useMemo(() => 1, []);",
    d: '{"dependencies":{"express":"5"}}',
    e: '{"dependencies":{"react":"19"}}'
  };
  const fetched = [];
  const tree = [file('src/App.jsx', 'a'), file('server.js', 'b'), file('package.json', 'd')];
  t.mock.method(provider, 'fetchFileContent', async (_, repo, path, sha) => {
    fetched.push(path);
    return sources[sha[0]];
  });
  async function scan() {
    const repos = [{ name: 'demo', tree }];
    const deps = await provider.getDependencies('owner', repos);
    return { deps, evidence: await service.aggregateUserEvidence('owner', repos) };
  }
  const before = await scan();
  assert.equal(fetched.length, 3);
  const repeat = await scan();
  assert.deepEqual(repeat, before);
  assert.equal(fetched.length, 3);
  repeat.evidence.react.proofs[0].line = 500;
  assert.deepEqual(await scan(), before);
  tree[0] = file('src/App.jsx', 'c');
  const changed = await scan();
  assert.equal(fetched.length, 4);
  assert.deepEqual(changed.evidence.react.patterns, ['useMemo']);
  tree.splice(1, 2, file('package.json', 'e'));
  const removed = await scan();
  assert.equal(removed.evidence.express, undefined);
  assert.deepEqual(removed.deps, ['react']);
  assert.equal(fetched.length, 5);
  tree[0] = file('src/Home.jsx', 'c');
  assert.equal((await scan()).evidence.react.proofs[0].file, 'src/Home.jsx');
});

test('concurrent reads share work, failed reads retry and eviction is bounded', async () => {
  const cache = new BlobResults(2);
  let reads = 0;
  const read = (id, owner = 'owner') => cache.get('source', owner, 'repo', file('app.js', id), async () => {
    if (++reads === 1) throw new Error('network');
    return { count: reads };
  });
  await assert.rejects(read('a'), /network/);
  const [one, two] = await Promise.all([read('a'), read('a')]);
  assert.equal(reads, 2);
  assert.notEqual(one, two);
  await read('b');
  await read('a');
  await read('c');
  await read('b');
  assert.equal(reads, 5);
  await read('b', 'other');
  assert.equal(reads, 6);
  await read('');
  await read('');
  assert.equal(reads, 8);
});

test('missing skill clears only matching scan evidence, preserving independent assessments', () => {
  const record = { evidence: [{ source: 'challenge', rawScore: 84 }] };
  applyGitHubScore(record, true, undefined, 'dev', 'app');
  assert.equal(refreshMissingSkill(record, 'dev', 'other'), false);
  assert.equal(refreshMissingSkill(record, 'dev'), false);
  assert.equal(record.score, 20);
  assert.equal(refreshMissingSkill(record, 'Dev', 'App'), true);
  assert.deepEqual(record.evidence, [{ source: 'challenge', rawScore: 84 }]);
  assert.equal(record.score, null);
});
