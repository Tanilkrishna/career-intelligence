const blobResults = require('./blobResults');
const githubProvider = require('../providers/github.provider');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

// Resolve file-local imports and instances through immutable bindings only.
// Limit alias chasing, including cycles, and never evaluate source code.
function origin(path, remaining = 12) {
  if (!path?.node || remaining <= 0) return;
  const next = p => origin(p, remaining - 1);
  const node = path.node;
  if (path.isIdentifier()) {
    const binding = path.scope.getBinding(node.name);
    if (!binding?.constant) return;
    const source = binding.path;
    if (source.parentPath.isImportDeclaration()) {
      const pkg = source.parent.source.value;
      if (source.parent.importKind === 'type' || source.node.importKind === 'type') return;
      return source.isImportSpecifier() ? pkg + '.' + source.node.imported.name : pkg;
    }
    if (!source.isVariableDeclarator()) return;
    const base = next(source.get('init'));
    if (!base) return;
    if (source.get('id').isIdentifier()) return base;
    if (source.get('id').isObjectPattern()) {
      const prop = source.node.id.properties.find(p => !p.computed && p.value?.name === node.name);
      if (prop) return base + '.' + prop.key.name;
    }
  }
  if (path.isMemberExpression() && !node.computed) {
    const base = next(path.get('object'));
    if (base) return base + '.' + node.property.name;
  }
  if (path.isCallExpression() || path.isNewExpression()) {
    if (node.callee.name === 'require' && !path.scope.hasBinding('require') &&
        node.arguments[0]?.type === 'StringLiteral') return node.arguments[0].value;
    const base = next(path.get('callee'));
    if (base) return base + '()';
  }
}

const hookDepth = new Map([
  ['useState', 1], ['useEffect', 1], ['useRef', 1], ['useContext', 2],
  ['useCallback', 2], ['useMemo', 2], ['useReducer', 2], ['useLayoutEffect', 2]
]);

function scanCode(content, file, evidence) {
  let ast;
  try {
    ast = parser.parse(content, {
      sourceType: 'unambiguous',
      plugins: ['typescript', 'decorators-legacy', ...(file.endsWith('.ts') ? [] : ['jsx'])]
    });
  } catch {
    return; // Unparseable files cannot substantiate a code match.
  }
  const touched = new Set();
  function visit(path) {
    const target = origin(path.get('callee'));
    if (!target) return;
    function record(tech, pattern, depth) {
      touched.add(tech);
      const result = evidence[tech];
      result.usageCount++;
      result.depth = Math.max(result.depth, depth);
      result.patterns.add(pattern);
      if (result.proofs.length < 20) {
        result.proofs.push({ pattern, file, line: path.node.loc.start.line });
      }
    }
    const args = path.node.arguments.length;
    if (/^(?:node:)?(?:https?\.createServer|fs(?:\/promises|\.promises)?\.(?:readFile|writeFile|createReadStream)|stream\.pipeline)$/.test(target)) {
      return record('nodejs', target, target.endsWith('createServer') ? 2 : 1);
    }
    if (target === 'mongoose.Schema') return record('mongoose', 'Schema', 1);
    if (path.isNewExpression()) return;
    if (target === 'mongoose.model' && args >= 2) return record('mongoose', 'Model', 1);
    if (/^mongoose\.Schema\(\)\.(pre|post)$/.test(target) && args >= 2) {
      return record('mongoose', 'Middleware', 3);
    }
    if (target === 'mongoose.model().aggregate' && args) return record('mongoose', 'Aggregation', 3);
    if (target === 'express') return record('express', 'Application', 1);
    if (target === 'express.Router') return record('express', 'Router', 1);
    if (/^express(?:\.Router)?\(\)\.(get|post|put|patch|delete|all)$/.test(target) && args >= 2) {
      return record('express', 'Route', 2);
    }
    if (/^express(?:\.Router)?\(\)\.use$/.test(target) && args) {
      const handler = path.node.arguments.at(-1);
      const errorHandler = ['FunctionExpression', 'ArrowFunctionExpression'].includes(handler.type)
        && handler.params.length === 4;
      return record('express', errorHandler ? 'Error middleware' : 'Middleware', errorHandler ? 3 : 2);
    }
    if (!target.startsWith('react.')) return;
    const name = target.slice(6);
    if (!hookDepth.has(name)) return;
    const fn = path.getFunctionParent();
    const owner = fn?.node.id?.name ?? fn?.parentPath.node.id?.name;
    const custom = /^use[A-Z]/.test(owner ?? '');
    record('react', name, custom ? 3 : hookDepth.get(name));
    if (custom) evidence.react.patterns.add('customHooks');
  }
  traverse(ast, { CallExpression: visit, NewExpression: visit });
  for (const tech of touched) evidence[tech].filesAnalyzed++;
  return true;
}

const PATTERNS = {
  'architecture': [
    { name: 'Microservices', regex: /(gateway|docker-compose|kubernetes|proxy_pass)/gi, depth: 3 },
    { name: 'EventDriven', regex: /(kafka|rabbitmq|pubsub|redis\.createClient.*\.on|EventEmitter)/gi, depth: 3 },
    { name: 'DataModeling', regex: /(prisma|typeorm|sequelize|knex|migrations)/gi, depth: 2 },
    { name: 'Observability', regex: /(winston|pino|prometheus|otel|tracing|sentry)/gi, depth: 2 }
  ]
};

// Take one file per source area before taking another from the same area.
// Keep the API budget fixed and the selection stable across tree orderings.
function sampleFiles(tree) {
  const groups = [ 'model', 'route', 'hook', 'page', 'component', 'entry', 'source', 'other' ];
  const buckets = new Map(groups.map(group => [group, []]));
  for (const file of tree) {
    const path = file.path;
    if (file.type !== 'blob' || !/\.[jt]sx?$/.test(path) ||
        /(^|\/)(node_modules|dist|build|coverage|tests?|__tests__|vendor)\/|\.(test|spec|min|d)\./i.test(path)) continue;
    const match = path.match(/(?:^|[/.])(model|route|hook|page|component)s?(?:\/|\.)/i);
    const group = match ? match[1].toLowerCase()
      : /(?:^|\/)(app|server|main)\.[jt]sx?$/i.test(path) ? 'entry'
      : /(?:^|\/)src\//.test(path) ? 'source' : 'other';
    buckets.get(group).push(file);
  }
  const priority = path => /\.model\.|\.route\./i.test(path) ? 0
    : /(?:^|\/)index\.|\/plugins\//i.test(path) ? 2 : 1;
  for (const files of buckets.values()) {
    files.sort((a, b) => priority(a.path) - priority(b.path) || a.path.localeCompare(b.path, 'en'));
  }
  const selected = [];
  const eligible = [...buckets.values()].reduce((n, files) => n + files.length, 0);
  for (let i = 0; i < 8; i++) {
    for (const files of buckets.values()) {
      if (files[i]) selected.push(files[i]);
      if (selected.length === 8) return { selected, eligible };
    }
  }
  return { selected, eligible };
}

function emptyEvidence() {
  return {
    sample: { parsedFiles: 0, reposParsed: 0, eligible: 0 },
    nodejs: { bindingChecked: true, usageCount: 0, patterns: new Set(), depth: 0, filesAnalyzed: 0, proofs: [] },
    react: { bindingChecked: true, usageCount: 0, patterns: new Set(), depth: 0, filesAnalyzed: 0, proofs: [] },
    express: { bindingChecked: true, usageCount: 0, patterns: new Set(), depth: 0, filesAnalyzed: 0, proofs: [] },
    mongoose: { bindingChecked: true, usageCount: 0, patterns: new Set(), depth: 0, filesAnalyzed: 0, proofs: [] },
    architecture: { usageCount: 0, patterns: new Set(), depth: 0, filesAnalyzed: 0, proofs: [] }
  };
}

function analyzeFile(content, file) {
  const evidence = emptyEvidence();
  if (scanCode(content, file.path, evidence)) evidence.sample.parsedFiles++;
  for (const [tech, patterns] of Object.entries(PATTERNS)) {
    const result = evidence[tech];
    const before = result.usageCount;
    for (const pattern of patterns) {
      for (const match of content.matchAll(pattern.regex)) {
        result.usageCount++;
        result.patterns.add(pattern.name);
        result.depth = Math.max(result.depth, pattern.depth);
        if (result.proofs.length < 20) {
          const line = content.slice(0, match.index).split('\n').length;
          result.proofs.push({ pattern: pattern.name, file: file.path, line });
        }
      }
    }
    if (result.usageCount > before) result.filesAnalyzed++;
  }
  for (const entry of Object.values(evidence)) {
    for (const proof of entry.proofs || []) proof.sha = file.sha;
  }
  return evidence;
}

function mergeFile(target, source) {
  target.sample.parsedFiles += source.sample.parsedFiles;
  for (const [name, data] of Object.entries(source)) {
    if (name === 'sample' || !data.usageCount) continue;
    const result = target[name];
    result.usageCount += data.usageCount;
    result.filesAnalyzed += data.filesAnalyzed;
    result.depth = Math.max(result.depth, data.depth);
    for (const pattern of data.patterns) result.patterns.add(pattern);
    result.proofs.push(...data.proofs.slice(0, 20 - result.proofs.length));
  }
}

class CodeAnalysisService {
  async getRepoEvidence(username, repoName, snapshot) {
    const tree = snapshot ?? await githubProvider.fetchRepoTree(username, repoName);
    const { selected, eligible } = sampleFiles(tree);

    const evidence = emptyEvidence();
    evidence.sample.eligible = eligible;
    // Keep API concurrency bounded and merge in deterministic tree order.
    for (let offset = 0; offset < selected.length; offset += 3) {
      const results = await Promise.all(selected.slice(offset, offset + 3).map(file =>
        blobResults.get('source', username, repoName, file, async () => {
          const content = await githubProvider.fetchFileContent(username, repoName, file.path, file.sha);
          return content ? analyzeFile(content, file) : null;
        })));
      for (const result of results) if (result) mergeFile(evidence, result);
    }

    Object.keys(evidence).forEach(tech => {
      if (tech === "sample") return;
      evidence[tech].patterns = Array.from(evidence[tech].patterns);
    });

    evidence.sample.reposParsed = Number(evidence.sample.parsedFiles > 0);
    return evidence;
  }

  async getEngineeringBaseline(username, repos) {
    let testPresence = 0;
    let configStandards = 0;
    let structureDepth = 0;
    let totalFiles = 0;

    // Sampling the most recent 3 repos for baseline signals
    const sampleRepos = repos.slice(0, 3);
    
    for (const repo of sampleRepos) {
      const tree = repo.tree;
      
      // 1. Check for tests
      const hasTests = tree.some(n => 
        n.path.includes('test') || n.path.includes('spec') || n.path.endsWith('.test.js') || n.path.endsWith('.spec.js')
      );
      if (hasTests) testPresence += 33;

      // 2. Check for configs (Lint, Prettier, TS, Docker, CI)
      const hasConfig = tree.some(n => 
        ['.eslintrc', '.prettierrc', 'tsconfig.json', 'Dockerfile', '.github/workflows'].some(c => n.path.includes(c))
      );
      if (hasConfig) configStandards += 33;

      // 3. Structure depth
      const maxDepth = Math.max(...tree.map(n => n.path.split('/').length));
      if (maxDepth > 3) structureDepth += 10;
      
      totalFiles += tree.length;
    }

    const baselineScore = Math.min(100, (testPresence + configStandards + structureDepth));
    return {
      score: Math.round(baselineScore),
      signals: {
        tests: testPresence > 0,
        configs: configStandards > 0,
        depth: structureDepth > 0
      }
    };
  }

  async aggregateUserEvidence(username, repos) {
    const aggregated = {
      sample: { parsedFiles: 0, reposParsed: 0, eligible: 0 },
      engineeringBaseline: await this.getEngineeringBaseline(username, repos)
    };

    // Analyze top 5 most recently updated repos for deep patterns
    const topRepos = repos.slice(0, 5);
    
    for (const repo of topRepos) {
      const repoEvidence = await this.getRepoEvidence(username, repo.name, repo.tree);
      if (!repoEvidence) continue;

      aggregated.sample.eligible += repoEvidence.sample.eligible;
      aggregated.sample.parsedFiles += repoEvidence.sample.parsedFiles;
      aggregated.sample.reposParsed += repoEvidence.sample.reposParsed;
      Object.entries(repoEvidence).forEach(([tech, data]) => {
        if (data.usageCount > 0) {
          if (!aggregated[tech]) {
            aggregated[tech] = { usageCount: 0, patterns: new Set(), maxDepth: 0, repos: new Set(), filesAnalyzed: 0, proofs: [] };
          }
          if (data.bindingChecked) aggregated[tech].bindingChecked = true;
          aggregated[tech].usageCount += data.usageCount;
          aggregated[tech].filesAnalyzed += data.filesAnalyzed;
          data.patterns.forEach(p => aggregated[tech].patterns.add(p));
          aggregated[tech].maxDepth = Math.max(aggregated[tech].maxDepth, data.depth);
          aggregated[tech].repos.add(repo.name);
          
          // Add proofs with repo context, limit total proofs to keep payload manageable
          if (data.proofs && aggregated[tech].proofs.length < 30) {
            const repoProofs = data.proofs.map(p => ({ ...p, repo: repo.name }));
            aggregated[tech].proofs.push(...repoProofs.slice(0, 5));
          }
        }
      });
    }

    // Serialize
    Object.keys(aggregated).forEach(tech => {
      if (tech === 'engineeringBaseline' || tech === 'sample') return;
      aggregated[tech].patterns = Array.from(aggregated[tech].patterns);
      aggregated[tech].repos = Array.from(aggregated[tech].repos);
    });

    return aggregated;
  }
}

module.exports = new CodeAnalysisService();
