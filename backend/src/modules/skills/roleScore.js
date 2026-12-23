// The same role targets are used for both score and gap explanations.
function targetFor(skill, experience) {
  const factor = experience === 'Beginner' ? 0.8 : experience === 'Advanced' ? 1.2 : 1;
  return Math.min(100, Math.round(skill.targetScore * factor));
}

function roleScore(requirements, evaluations, experience) {
  const scores = new Map(evaluations.map(s => [String(s.skillId), s.score]));
  const targets = requirements.filter(r => targetFor(r, experience) > 0);
  const mandatory = targets.filter(r => r.priority === 'Mandatory');
  function average(group, value) {
    let total = 0;
    let weights = 0;
    for (const r of group) {
      const weight = r.weight || 5;
      const score = scores.get(String(r.skillId)) || 0;
      total += weight * value(score, r);
      weights += weight;
    }
    return weights ? total / weights : 0;
  }
  const coverage = average(mandatory.length ? mandatory : targets,
    (score, r) => Math.min(1, score / targetFor(r, experience)));
  const depth = average(targets, score => score / 100);
  return { coreScore: Math.round(600 * coverage), depthBonus: Math.round(300 * depth) };
}

module.exports = { roleScore, targetFor };
