const mongoose = require('mongoose');
const CareerProfile = require('../models/CareerProfile');
const JobRole = require('../models/JobRole');
const scoring = require('../services/scoringService');
const { generateRoadmap } = require('../services/roadmapService');
const { generateInsights } = require('../services/aiService');
const {
  recomputeCareerProfile,
  buildUserSkillMap,
  getResumeQuality100,
  preserveRoadmapProgress,
  computeSkillConfidence,
} = require('../services/careerComputationService');

/**
 * POST /api/career/profile
 * Create or update career profile with target role
 */
exports.upsertProfile = async (req, res) => {
  const { targetRoleId, yearsExperience, projectCount, resumeQualityScore } = req.body;
  const userId = req.user.id;

  if (targetRoleId && !mongoose.Types.ObjectId.isValid(targetRoleId)) {
    return res.status(400).json({ message: 'Invalid targetRoleId' });
  }

  let targetRoleName = '';
  let jobRole = null;
  if (targetRoleId) {
    jobRole = await JobRole.findById(targetRoleId).populate('requiredSkills.skillId').lean();
    if (!jobRole) return res.status(404).json({ message: 'Job role not found' });
    targetRoleName = jobRole.roleName;
  }

  const profile = await CareerProfile.findOneAndUpdate(
    { userId },
    {
      userId,
      targetRoleId: targetRoleId || undefined,
      targetRoleName,
      yearsExperience: yearsExperience ?? 0,
      projectCount: projectCount ?? 0,
      resumeQualityScore: resumeQualityScore ?? 5,
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  // Auto-calculate if we have a target role
  if (jobRole) {
    await recomputeCareerProfile({ userId, profile, jobRole });
  }

  res.json(profile);
};

/**
 * GET /api/career/profile
 * Get career profile for the authenticated user
 */
exports.getProfile = async (req, res) => {
  const profile = await CareerProfile.findOne({ userId: req.user.id }).lean();
  if (!profile) {
    return res.json({
      userId: req.user.id,
      targetRoleName: '',
      readinessScore: 0,
      readinessBreakdown: { skillCoverage: 0, projectRelevance: 0, experienceWeight: 0, resumeQuality: 0 },
      interpretation: 'Not Assessed',
      roadmap: [],
      progressHistory: [],
      estimatedTotalWeeks: 0,
      currentPhase: 0,
      completionPercentage: 0,
      yearsExperience: 0,
      projectCount: 0,
      resumeQualityScore: 5,
    });
  }
  res.json(profile);
};

/**
 * GET /api/career/roadmap
 * Get roadmap with AI insights for the authenticated user
 */
exports.getRoadmap = async (req, res) => {
  const profile = await CareerProfile.findOne({ userId: req.user.id }).lean();
  if (!profile || !profile.targetRoleId) {
    return res.status(400).json({ message: 'Set a target role first by updating your career profile.' });
  }

  const jobRole = await JobRole.findById(profile.targetRoleId).populate('requiredSkills.skillId').lean();
  if (!jobRole) return res.status(404).json({ message: 'Target job role no longer exists.' });

  const userSkillMap = await buildUserSkillMap(req.user.id);

  const skillGaps = scoring.identifySkillGaps(userSkillMap, jobRole.requiredSkills);
  const skillCoverage = scoring.calculateSkillCoverage(userSkillMap, jobRole.requiredSkills);
  const projectRelevance = scoring.calculateProjectRelevance(profile.projectCount);
  const experienceWeight = scoring.calculateExperienceWeight(profile.yearsExperience);
  const resumeQuality = getResumeQuality100(profile);
  const readinessResult = scoring.calculateReadinessScore({ skillCoverage, projectRelevance, experienceWeight, resumeQuality });

  const roadmap = generateRoadmap(skillGaps, profile.targetRoleName);
  preserveRoadmapProgress(profile.roadmap || [], roadmap.phases);

  const aiInsights = generateInsights({
    readinessResult,
    skillGaps,
    targetRoleName: profile.targetRoleName,
    yearsExperience: profile.yearsExperience,
  });

  res.json({
    roadmap: { phases: roadmap.phases },
    estimatedTotalWeeks: roadmap.estimatedTotalWeeks,
    currentPhase: roadmap.currentPhase,
    completionPercentage: roadmap.completionPercentage,
    targetRole: profile.targetRoleName,
    skillGaps,
    aiInsights,
  });
};

/**
 * GET /api/career/readiness
 * Get detailed readiness scoring with AI feedback
 */
exports.getReadiness = async (req, res) => {
  const profile = await CareerProfile.findOne({ userId: req.user.id }).lean();
  if (!profile || !profile.targetRoleId) {
    return res.status(400).json({ message: 'Set a target role first by updating your career profile.' });
  }

  const jobRole = await JobRole.findById(profile.targetRoleId).populate('requiredSkills.skillId').lean();
  if (!jobRole) return res.status(404).json({ message: 'Target job role no longer exists.' });

  const userSkillMap = await buildUserSkillMap(req.user.id);

  const skillCoverage = scoring.calculateSkillCoverage(userSkillMap, jobRole.requiredSkills);
  const projectRelevance = scoring.calculateProjectRelevance(profile.projectCount);
  const experienceWeight = scoring.calculateExperienceWeight(profile.yearsExperience);
  const resumeQuality = getResumeQuality100(profile);
  const readinessResult = scoring.calculateReadinessScore({ skillCoverage, projectRelevance, experienceWeight, resumeQuality });

  const skillGaps = scoring.identifySkillGaps(userSkillMap, jobRole.requiredSkills);

  // P2.2: Attach confidence to each skill gap entry
  const skillGapsWithConfidence = skillGaps.map(gap => ({
    ...gap,
    confidence: computeSkillConfidence(userSkillMap[gap.skillId]),
  }));

  const aiInsights = generateInsights({
    readinessResult,
    skillGaps: skillGapsWithConfidence,
    targetRoleName: profile.targetRoleName,
    yearsExperience: profile.yearsExperience,
  });

  res.json({
    readiness: readinessResult,
    targetRole: profile.targetRoleName,
    skillGaps: skillGapsWithConfidence,
    aiInsights,
  });
};

/**
 * POST /api/career/progress
 * Update a milestone or record progress
 */
exports.updateProgress = async (req, res) => {
  const { phaseIndex, milestoneIndex, completed, notes } = req.body;

  const profile = await CareerProfile.findOne({ userId: req.user.id });
  if (!profile) return res.status(404).json({ message: 'Career profile not found. Create one first.' });
  if (!profile.roadmap || profile.roadmap.length === 0) {
    return res.status(400).json({ message: 'No roadmap generated yet. Set a target role first.' });
  }

  if (phaseIndex < 0 || phaseIndex >= profile.roadmap.length) {
    return res.status(400).json({ message: 'Invalid phase index.' });
  }

  const phase = profile.roadmap[phaseIndex];
  if (milestoneIndex < 0 || milestoneIndex >= phase.milestones.length) {
    return res.status(400).json({ message: 'Invalid milestone index.' });
  }

  phase.milestones[milestoneIndex].completed = completed;
  phase.milestones[milestoneIndex].completedAt = completed ? new Date() : null;

  // Check if all milestones in this phase are completed
  const allCompleted = phase.milestones.every(m => m.completed);
  if (allCompleted) {
    phase.status = 'completed';
    // Unlock next phase
    if (phaseIndex + 1 < profile.roadmap.length) {
      profile.roadmap[phaseIndex + 1].status = 'active';
    }
  } else {
    phase.status = 'active';
  }

  // Record progress entry
  profile.progressHistory.push({
    skillName: phase.name,
    previousLevel: completed ? 'incomplete' : 'complete',
    newLevel: completed ? 'complete' : 'incomplete',
    notes: notes || `${completed ? 'Completed' : 'Uncompleted'}: ${phase.milestones[milestoneIndex].title}`,
    timestamp: new Date(),
  });

  // Recalculate completion percentage
  const totalMilestones = profile.roadmap.reduce((sum, p) => sum + p.milestones.length, 0);
  const completedMilestones = profile.roadmap.reduce(
    (sum, p) => sum + p.milestones.filter(m => m.completed).length, 0
  );
  profile.completionPercentage = totalMilestones > 0
    ? Math.round((completedMilestones / totalMilestones) * 100)
    : 0;

  // Update current phase
  let currentPhase = 0;
  for (let i = 0; i < profile.roadmap.length; i++) {
    if (profile.roadmap[i].status === 'active') {
      currentPhase = i;
      break;
    }
    if (profile.roadmap[i].status === 'completed') {
      currentPhase = i + 1;
    }
  }
  profile.currentPhase = Math.min(currentPhase, profile.roadmap.length - 1);

  await profile.save();

  res.json({
    success: true,
    completionPercentage: profile.completionPercentage,
    currentPhase: profile.currentPhase,
    roadmap: { phases: profile.roadmap },
  });
};

/**
 * GET /api/career/progress
 * Get progress history
 */
exports.getProgress = async (req, res) => {
  const profile = await CareerProfile.findOne({ userId: req.user.id }).lean();
  if (!profile) {
    return res.json({ progressHistory: [], completionPercentage: 0, currentPhase: 0, roadmap: { phases: [] } });
  }

  res.json({
    progressHistory: profile.progressHistory || [],
    completionPercentage: profile.completionPercentage,
    currentPhase: profile.currentPhase,
    roadmap: { phases: profile.roadmap || [] },
  });
};
