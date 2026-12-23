function scanTarget(username, specificRepo) {
  return (specificRepo ? username + '/' + specificRepo : username).toLowerCase();
}

function refreshMissingSkill(record, username, specificRepo) {
  const target = scanTarget(username, specificRepo);
  const previous = record.evidence.find(entry => entry.source === 'code_patterns');
  // Older records lack reliable scope. Never infer deletion across targets.
  if (previous?.metadata?.target !== target) return false;
  record.evidence = record.evidence.filter(entry => !['dependency', 'code_patterns'].includes(entry.source));
  record.score = null;
  record.confidence = null;
  record.lastEvaluatedAt = new Date();
  return true;
}

function applyGitHubScore(record, present, evidence, username, specificRepo) {
  const presence = present ? 100 : 0;
  const count = evidence?.usageCount ?? 0;
  const usage = Math.min(100, count / ((evidence?.filesAnalyzed ?? 0) + 0.5) * 20);
  const level = evidence?.maxDepth ?? evidence?.depth ?? 0;
  const depth = level >= 3 ? 100 : level >= 2 ? 60 : level >= 1 ? 30 : 0;
  const repos = count ? (specificRepo ? [specificRepo] : evidence.repos ?? []) : [];

  record.score = Math.round(presence * 0.2 + usage * 0.3 + depth * 0.5);
  record.confidence = null; // No human-calibrated probability is available.
  record.lastEvaluatedAt = new Date();
  record.evidence = [
    ...record.evidence.filter(e => !['dependency', 'code_patterns'].includes(e.source)),
    { source: 'dependency', rawScore: presence },
    {
      source: 'code_patterns',
      rawScore: Math.round((usage + depth) / 2),
      metadata: { target: scanTarget(username, specificRepo), usage, depth, bindingChecked: evidence?.bindingChecked === true, repos: repos.map(name => username + '/' + name) }
    }
  ];
}

module.exports = { applyGitHubScore, refreshMissingSkill };
