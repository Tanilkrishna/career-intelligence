function indexDependencies(dependencies) {
   const names = new Set(dependencies.map(name => name.trim().toLowerCase()));
   return skill => [skill.name, ...(skill.aliases || [])]
     .some(alias => !!alias && names.has(alias.trim().toLowerCase()));
 }

function scoreEvidence(present, evidence) {
   if (!(evidence?.usageCount > 0)) return { score: 0, implementation: 0 };
   const usage = Math.min(100, 20 * evidence.usageCount / (evidence.filesAnalyzed + 0.5));
   const depth = [0, 30, 60, 100][Math.min(3, evidence.depth ?? evidence.maxDepth ?? 0)] || 0;
   const points = usage * 0.3 + depth * 0.5;
   return { score: Math.round(points + (present ? 20 : 0)), implementation: Math.round(points / 0.8) };
 }

module.exports = { indexDependencies, scoreEvidence };
