const LEVEL_VALUE = { none: 0, beginner: 1, intermediate: 2, advanced: 3 };
const IMPORTANCE_WEIGHT = { core: 3, secondary: 2, 'nice-to-have': 1 };

function verifiedLevel(skill) {
   const level = skill?.verifiedLevel;
   return Object.hasOwn(LEVEL_VALUE, level) ? level : 'none';
 }

/**
 * Calculate skill coverage: weighted ratio of user level vs required level
 * For each required skill, compute: min(currentValue, requiredValue) / requiredValue * weight
 * Sum weighted scores / sum total weights → scale to 0-100
 */
function calculateSkillCoverage(userSkillMap, requiredSkills) {
  let totalWeight = 0;
  let earnedWeight = 0;

  for (const req of requiredSkills) {
    const skillIdStr = req.skillId?._id?.toString() || req.skillId?.toString();
    const weight = IMPORTANCE_WEIGHT[req.importance] || 1;
    totalWeight += weight;

    const userSkill = userSkillMap[skillIdStr];
    const currentLevel = verifiedLevel(userSkill);

    const currentValue = LEVEL_VALUE[currentLevel] || 0;
    const requiredValue = LEVEL_VALUE[req.minimumLevel] || 1;

    const ratio = Math.min(currentValue, requiredValue) / requiredValue;
    earnedWeight += ratio * weight;
  }

  return totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;
}

/**
 * Project relevance: 0 projects → 20, 1 → 40, 2 → 60, 3 → 75, 4+ → 90
 */
function calculateProjectRelevance(projectCount) {
  if (projectCount <= 0) return 20;
  if (projectCount === 1) return 40;
  if (projectCount === 2) return 60;
  if (projectCount === 3) return 75;
  return 90;
}

/**
 * Experience weight: 0 → 20, 1 → 40, 2 → 60, 3 → 75, 4+ → 90
 */
function calculateExperienceWeight(yearsExperience) {
  // Interpolate between the published whole-year anchors.
  const anchors = [20, 40, 60, 75, 90];
  if (!Number.isFinite(yearsExperience) || yearsExperience <= 0) return anchors[0];
  if (yearsExperience >= 4) return anchors[4];
  const i = Math.floor(yearsExperience);
  return Math.round(anchors[i] + (yearsExperience - i) * (anchors[i + 1] - anchors[i]));
}

/**
 * Resume quality: normalize 1-10 score to 0-100
 */
function calculateResumeQuality(resumeQualityScore) {
  const clamped = Math.max(1, Math.min(10, resumeQualityScore || 5));
  return Math.round((clamped / 10) * 100);
}

/**
 * Overall readiness formula:
 * (skillCoverage * 0.6) + (projectRelevance * 0.2) + (experienceWeight * 0.1) + (resumeQuality * 0.1)
 */
function calculateReadinessScore({ skillCoverage, projectRelevance, experienceWeight, resumeQuality }) {
  const overall = Math.round(
    (skillCoverage * 0.6) +
    (projectRelevance * 0.2) +
    (experienceWeight * 0.1) +
    (resumeQuality * 0.1)
  );

  let interpretation;
  if (overall >= 85) interpretation = 'Job Ready';
  else if (overall >= 70) interpretation = 'Advanced';
  else if (overall >= 50) interpretation = 'Intermediate';
  else if (overall >= 30) interpretation = 'Developing';
  else interpretation = 'Beginner';

  return {
    overall,
    breakdown: { skillCoverage, projectRelevance, experienceWeight, resumeQuality },
    interpretation,
  };
}

/**
 * Identify skill gaps for a target role
 * Returns array of { skillName, currentLevel, requiredLevel, importance, met, gap, priority }
 * Sorted by priority (critical > high > medium > met)
 */
function identifySkillGaps(userSkillMap, requiredSkills) {
  const PRIORITY_ORDER = { critical: 0, high: 1, medium: 2, met: 3 };

  const gaps = requiredSkills.map((req) => {
    const skillDoc = req.skillId;
    const skillIdStr = skillDoc?._id?.toString() || req.skillId?.toString();
    const skillName = skillDoc?.name || 'Unknown';

    const userSkill = userSkillMap[skillIdStr];
    const currentLevel = verifiedLevel(userSkill);

    const currentValue = LEVEL_VALUE[currentLevel] || 0;
    const requiredValue = LEVEL_VALUE[req.minimumLevel] || 1;
    const gap = Math.max(0, requiredValue - currentValue);
    const met = currentValue >= requiredValue;

    let priority;
    if (met) priority = 'met';
    else if (gap >= 3) priority = 'critical';
    else if (gap >= 2) priority = 'high';
    else priority = 'medium';

    return {
      skillName,
      skillId: skillIdStr,
      claimedLevel: userSkill?.claimedLevel || null,
      currentLevel,
      requiredLevel: req.minimumLevel,
      importance: req.importance,
      met,
      gap,
      priority,
    };
  });

  gaps.sort((a, b) => {
    const pa = PRIORITY_ORDER[a.priority] ?? 99;
    const pb = PRIORITY_ORDER[b.priority] ?? 99;
    if (pa !== pb) return pa - pb;
    return (IMPORTANCE_WEIGHT[b.importance] || 0) - (IMPORTANCE_WEIGHT[a.importance] || 0);
  });

  return gaps;
}

module.exports = {
  calculateSkillCoverage,
  calculateProjectRelevance,
  calculateExperienceWeight,
  calculateResumeQuality,
  calculateReadinessScore,
  identifySkillGaps,
  LEVEL_VALUE,
  IMPORTANCE_WEIGHT,
};
