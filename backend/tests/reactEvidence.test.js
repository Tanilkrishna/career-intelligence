const test = require('node:test');
const assert = require('node:assert/strict');
const provider = require('../src/providers/github.provider');
const analysis = require('../src/services/codeAnalysis.service');

for (const [label, source, count, depth] of [
  ['built-in counted once', "import {useState} from 'react'; function App(){useState(0)}", 1, 1],
  ['alias and multiline', "import {useMemo as memo} from 'react'; memo (\n()=>0,[])", 1, 2],
  ['namespace', "import * as R from 'react'; R.useEffect(()=>{})", 1, 1],
  ['custom definition', "const {useState:s}=require('react'); const useCart=()=>s([])", 1, 3],
  ['comment and string', "import {useState} from 'react'; /* useState(0) */ const s='useMemo()'", 0, 0],
  ['shadowed import', "import {useState} from 'react'; function f(useState){useState(0)}", 0, 0],
  ['unrelated hook', "import {useData} from 'other'; useData()", 0, 0],
  ['invalid syntax', 'function ( { useState(0)', 0, 0]
]) {
  test(label, async t => {
    t.mock.method(provider, 'fetchRepoTree', async () => [{ type: 'blob', path: 'src/App.tsx' }]);
    t.mock.method(provider, 'fetchFileContent', async () => source);
    const { react } = await analysis.getRepoEvidence('dev', 'app');
    assert.deepEqual([react.usageCount, react.depth, react.filesAnalyzed], [count, depth, Number(count > 0)]);
  });
}
