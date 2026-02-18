const UserSkill = require('../models/UserSkill');
const scoring = require('./scoringService');
const { generateRoadmap } = require('./roadmapService');

/**
 * Get resume quality on 0-100 scale.
 * Prefers resumeQualityComposite (from resume-evaluation module)
 * over legacy self-reported resumeQualityScore (1-10).
 */
function getResumeQuality100(profile) {
  if (profile.resumeQualityComposite > 0) {
    return profile.resumeQualityComposite;
  }
  return scoring.calculateResumeQuality(profile.resumeQualityScore);
}

/**
 * Preserve milestone completion state from old roadmap phases
 * onto newly generated roadmap phases (matched by index).
 */
function preserveRoadmapProgress(oldPhases, newPhases) {
  if (!oldPhases || oldPhases.length === 0) return newPhases;

  for (let i = 0; i < newPhases.length && i < oldPhases.length; i++) {
    if (oldPhases[i].status === 'completed' || oldPhases[i].status === 'active') {
      newPhases[i].status = oldPhases[i].status;
    }
    for (let j = 0; j < newPhases[i].milestones.length && j < oldPhases[i].milestones.length; j++) {
      newPhases[i].milestones[j].completed = oldPhases[i].milestones[j].completed;
      newPhases[i].milestones[j].completedAt = oldPhases[i].milestones[j].completedAt;
    }
  }

  return newPhases;
}

/**
 * Build a skill map keyed by skill ObjectId string for a given user.
 */
async function buildUserSkillMap(userId) {
  const userSkills = await UserSkill.find({ userId }).populate('skillId').lean();
  const map = {};
  for (const us of userSkills) {
    if (us.skillId) map[us.skillId._id.toString()] = us;
  }
  return map;
}

/**
 * Recompute readiness score, skill gaps, and roadmap for a career profile.
 * Persists results to the profile document if save=true.
 *
 * Returns { readinessResult, skillGaps, roadmap } for callers that need the data.
 */
async function recomputeCareerProfile({ userId, profile, jobRole, save = true }) {
  const userSkillMap = await buildUserSkillMap(userId);

  const skillCoverage = scoring.calculateSkillCoverage(userSkillMap, jobRole.requiredSkills);
  const projectRelevance = scoring.calculateProjectRelevance(profile.projectCount);
  const experienceWeight = scoring.calculateExperienceWeight(profile.yearsExperience);
  const resumeQuality = getResumeQuality100(profile);

  const readinessResult = scoring.calculateReadinessScore({
    skillCoverage,
    projectRelevance,
    experienceWeight,
    resumeQuality,
  });

  const skillGaps = scoring.identifySkillGaps(userSkillMap, jobRole.requiredSkills);
  // P2.4: Adaptive pacing based on experience
  let totalWeeks = 26;
  if (profile.yearsExperience >= 3) totalWeeks = 18;
  else if (profile.yearsExperience >= 1) totalWeeks = 22;

  const roadmap = generateRoadmap(skillGaps, profile.targetRoleName, { totalWeeks });

  preserveRoadmapProgress(profile.roadmap || [], roadmap.phases);

  profile.readinessScore = readinessResult.overall;
  profile.readinessBreakdown = readinessResult.breakdown;
  profile.interpretation = readinessResult.interpretation;
  profile.roadmap = roadmap.phases;
  profile.estimatedTotalWeeks = roadmap.estimatedTotalWeeks;
  profile.currentPhase = roadmap.currentPhase;
  profile.completionPercentage = roadmap.completionPercentage;

  // P2.5: Push readiness snapshot (throttled)
  const snapshots = profile.readinessSnapshots || [];
  const lastSnapshot = snapshots.length > 0 ? snapshots[snapshots.length - 1] : null;
  const scoreChanged = !lastSnapshot || Math.abs(lastSnapshot.overall - readinessResult.overall) >= 2;
  const staleEnough = !lastSnapshot || (Date.now() - new Date(lastSnapshot.createdAt).getTime()) > 24 * 60 * 60 * 1000;

  if (scoreChanged || staleEnough) {
    snapshots.push({
      overall: readinessResult.overall,
      breakdown: { ...readinessResult.breakdown },
      interpretation: readinessResult.interpretation,
      createdAt: new Date(),
    });
    // Cap at 90 entries
    if (snapshots.length > 90) {
      snapshots.splice(0, snapshots.length - 90);
    }
    profile.readinessSnapshots = snapshots;
  }

  if (save) {
    await profile.save();
  }

  return { readinessResult, skillGaps, roadmap, userSkillMap };
}

/**
 * Compute a confidence score (0-100) for a user skill based on evidence sources.
 */
function computeSkillConfidence(userSkill) {
  if (!userSkill) return 0;
  const verified = userSkill.verifiedLevel && userSkill.verifiedLevel !== 'unverified';
  const claimed = !!userSkill.claimedLevel;
  const resumeMentioned = !!userSkill.resumeMentioned;

  if (verified) return 90;
  if (resumeMentioned && claimed) return 60;
  if (claimed) return 40;
  if (resumeMentioned) return 30;
  return 0;
}

module.exports = {
  getResumeQuality100,
  preserveRoadmapProgress,
  buildUserSkillMap,
  recomputeCareerProfile,
  computeSkillConfidence,
};
