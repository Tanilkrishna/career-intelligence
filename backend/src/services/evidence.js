const VERSION = 'code-v3';
const supported = new Set(['React', 'Express', 'Mongoose', 'Node.js']);

function indexDependencies(dependencies) {
  const names = new Set(dependencies.map(name => name.trim().toLowerCase()));
  return skill => [skill.name, ...(skill.aliases || [])]
    .some(alias => !!alias && names.has(alias.trim().toLowerCase()));
}

function scoreEvidence(present, evidence) {
  const count = evidence?.usageCount ?? 0;
  const usage = Math.min(100, 20 * count / ((evidence?.filesAnalyzed ?? 0) + 0.5));
  const level = evidence?.maxDepth ?? evidence?.depth ?? 0;
  const depth = count ? [0, 30, 60, 100][Math.min(3, level)] || 0 : 0;
  const points = usage * 0.3 + depth * 0.5;
  return { usage, depth, score: Math.round(points + (present && count ? 20 : 0)),
    implementation: Math.round(points / 0.8) };
}

// A Git blob ID is not a commit. Link to the live file and keep the
// sampled blob ID separately so a moving default branch is explicit.
function locations(evidence, username, specificRepo) {
  return (evidence?.proofs || []).slice(0, 5).flatMap(({ repo, file, line, pattern, sha }) => {
    const name = specificRepo || repo;
    if (!name || !file || !Number.isInteger(line) || line < 1) return [];
    const parts = [username, name, 'blob', 'HEAD', ...file.split('/')];
    if (parts.some(p => !p || p === '.' || p === '..')) return [];
    const url = 'https://github.com/' + parts.map(encodeURIComponent).join('/') + '#L' + line;
    return [{ repo: name, file, line, pattern, sha, url }];
  });
}

module.exports = { VERSION, supported, indexDependencies, scoreEvidence, locations };
