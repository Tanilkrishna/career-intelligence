const githubProvider = require('../providers/github.provider');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

// Resolve the actual binding at the call site, including aliases and shadowing.
function reactHook(path) {
  const callee = path.node.callee;
  const member = callee.type === 'MemberExpression' && !callee.computed;
  const ref = member ? callee.object : callee;
  if (ref.type !== 'Identifier') return;
  const binding = path.scope.getBinding(ref.name);
  if (!binding?.constant) return;
  const source = binding.path;
  if (source.parentPath.isImportDeclaration() && source.parent.source.value === 'react') {
    if (member && (source.isImportDefaultSpecifier() || source.isImportNamespaceSpecifier())) {
      return callee.property.name;
    }
    if (!member && source.isImportSpecifier()) return source.node.imported.name;
  }
  if (!source.isVariableDeclarator()) return;
  const { init, id } = source.node;
  if (init?.type !== 'CallExpression' || init.callee.name !== 'require' ||
      init.arguments[0]?.value !== 'react' || source.scope.hasBinding('require')) return;
  if (member && id.type === 'Identifier') return callee.property.name;
  if (!member && id.type === 'ObjectPattern') {
    return id.properties.find(p => p.value?.name === ref.name)?.key.name;
  }
}

const hookDepth = new Map([
  ['useState', 1], ['useEffect', 1], ['useRef', 1], ['useContext', 2],
  ['useCallback', 2], ['useMemo', 2], ['useReducer', 2], ['useLayoutEffect', 2]
]);

function scanReact(content, file, result) {
  let ast;
  try {
    ast = parser.parse(content, {
      sourceType: 'unambiguous',
      plugins: ['typescript', 'decorators-legacy', ...(file.endsWith('.ts') ? [] : ['jsx'])]
    });
  } catch {
    return; // Unparseable files cannot substantiate a code match.
  }
  const before = result.usageCount;
  traverse(ast, {
    CallExpression(path) {
      const name = reactHook(path);
      if (!hookDepth.has(name)) return;
      const fn = path.getFunctionParent();
      const owner = fn?.node.id?.name ?? fn?.parentPath.node.id?.name;
      const custom = /^use[A-Z]/.test(owner ?? '');
      result.usageCount++;
      result.depth = Math.max(result.depth, custom ? 3 : hookDepth.get(name));
      result.patterns.add(name);
      if (custom) result.patterns.add('customHooks');
      if (result.proofs.length < 20) {
        result.proofs.push({ pattern: name, file, line: path.node.loc.start.line });
      }
    }
  });
  if (result.usageCount > before) result.filesAnalyzed++;
}

const PATTERNS = {
  'express': [
    { name: 'Router', regex: /express\.Router\(\)/g, depth: 2 },
    { name: 'Middleware', regex: /app\.use\(.*next.*\)/g, depth: 3 },
    { name: 'Controllers', regex: /require\(.*controllers.*\)/g, depth: 2 }
  ],
  'mongoose': [
    { name: 'Schema', regex: /new mongoose\.Schema\(/g, depth: 1 },
    { name: 'Aggregation', regex: /\.aggregate\(\[/g, depth: 3 },
    { name: 'Middleware', regex: /\.pre\(['"]save['"]/g, depth: 3 }
  ],
  'architecture': [
    { name: 'Microservices', regex: /(gateway|docker-compose|kubernetes|proxy_pass)/gi, depth: 3 },
    { name: 'EventDriven', regex: /(kafka|rabbitmq|pubsub|redis\.createClient.*\.on|EventEmitter)/gi, depth: 3 },
    { name: 'DataModeling', regex: /(prisma|typeorm|sequelize|knex|migrations)/gi, depth: 2 },
    { name: 'Observability', regex: /(winston|pino|prometheus|otel|tracing|sentry)/gi, depth: 2 }
  ]
};

class CodeAnalysisService {
  async getRepoEvidence(username, repoName) {
    try {
      const tree = await githubProvider.fetchRepoTree(username, repoName);
      
      const relevantFiles = tree
        .filter(node => 
          node.type === 'blob' && 
          /\.(js|jsx|ts|tsx)$/.test(node.path) &&
          !node.path.includes('node_modules') &&
          !node.path.includes('dist') &&
          !node.path.includes('test')
        )
        .sort((a, b) => {
          const priority = (path) => (path.includes('src/') || path.includes('components/') || path.includes('routes/') || path.includes('models/')) ? -1 : 1;
          return priority(a.path) - priority(b.path);
        })
        .slice(0, 8);

      const evidence = {
        react: { bindingChecked: true, usageCount: 0, patterns: new Set(), depth: 0, filesAnalyzed: 0, proofs: [] },
        express: { usageCount: 0, patterns: new Set(), depth: 0, filesAnalyzed: 0, proofs: [] },
        mongoose: { usageCount: 0, patterns: new Set(), depth: 0, filesAnalyzed: 0, proofs: [] },
        architecture: { usageCount: 0, patterns: new Set(), depth: 0, filesAnalyzed: 0, proofs: [] }
      };

      for (const file of relevantFiles) {
        const content = await githubProvider.fetchFileContent(username, repoName, file.path);
        if (!content) continue;

        scanReact(content, file.path, evidence.react);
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
      }

      Object.keys(evidence).forEach(tech => {
        evidence[tech].patterns = Array.from(evidence[tech].patterns);
      });

      return evidence;
    } catch (error) {
      console.error(`[CodeAnalysis] Failed to analyze ${repoName}:`, error.message);
      return null;
    }
  }

  async getEngineeringBaseline(username, repos) {
    let testPresence = 0;
    let configStandards = 0;
    let structureDepth = 0;
    let totalFiles = 0;

    // Sampling the most recent 3 repos for baseline signals
    const sampleRepos = repos.slice(0, 3);
    
    for (const repo of sampleRepos) {
      const tree = await githubProvider.fetchRepoTree(username, repo.name);
      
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

  async aggregateUserEvidence(username) {
    const repos = await githubProvider.fetchUserRepos(username);
    const aggregated = {
      engineeringBaseline: await this.getEngineeringBaseline(username, repos)
    };

    // Analyze top 5 most recently updated repos for deep patterns
    const topRepos = repos.slice(0, 5);
    
    for (const repo of topRepos) {
      const repoEvidence = await this.getRepoEvidence(username, repo.name);
      if (!repoEvidence) continue;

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
      if (tech === 'engineeringBaseline') return;
      aggregated[tech].patterns = Array.from(aggregated[tech].patterns);
      aggregated[tech].repos = Array.from(aggregated[tech].repos);
    });

    return aggregated;
  }
}

module.exports = new CodeAnalysisService();
