const mongoose = require('mongoose');
const JobRole = require('../models/JobRole');
const UserSkill = require('../models/UserSkill');
const scoring = require('../services/scoringService');

exports.getJobRoles = async (req, res) => {
  const roles = await JobRole.find().populate('requiredSkills.skillId').lean();
  res.json(roles);
};

exports.analyzeGap = async (req, res) => {
  const { jobRoleId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(jobRoleId)) {
    return res.status(400).json({ message: 'Invalid jobRoleId' });
  }

  const jobRole = await JobRole.findById(jobRoleId).populate('requiredSkills.skillId').lean();
  if (!jobRole) {
    return res.status(404).json({ message: 'Job role not found' });
  }

  const userSkills = await UserSkill.find({ userId: req.user.id }).populate('skillId').lean();

  const userSkillMap = {};
  for (const us of userSkills) {
    if (us.skillId) {
      userSkillMap[us.skillId._id.toString()] = us;
    }
  }

  const gaps = scoring.identifySkillGaps(userSkillMap, jobRole.requiredSkills);
  const readinessScore = scoring.calculateSkillCoverage(userSkillMap, jobRole.requiredSkills);

  // Enrich gaps with topicScores and weakTopics (not in scoringService)
  for (const gap of gaps) {
    const userSkill = userSkillMap[gap.skillId];
    const topicScores = userSkill && userSkill.topicScores
      ? (userSkill.topicScores instanceof Map
        ? Object.fromEntries(userSkill.topicScores)
        : userSkill.topicScores)
      : {};
    const weakTopics = Object.entries(topicScores)
      .filter(([, score]) => score < 60)
      .map(([topic]) => topic);
    gap.topicScores = topicScores;
    gap.weakTopics = weakTopics;
  }

  const recommendations = [];
  for (const gap of gaps) {
    if (gap.met) continue;
    if (gap.currentLevel === 'none') {
      recommendations.push(
        `Learn ${gap.skillName} — you have no assessed level yet, but ${gap.requiredLevel} is required (${gap.importance}).`
      );
    } else {
      recommendations.push(
        `Improve ${gap.skillName} from ${gap.currentLevel} to ${gap.requiredLevel} (${gap.importance}).` +
        (gap.weakTopics.length > 0 ? ` Focus on weak topics: ${gap.weakTopics.join(', ')}.` : '')
      );
    }
  }

  const metCount = gaps.filter(g => g.met).length;

  res.json({
    roleName: jobRole.roleName,
    readinessScore,
    gaps,
    recommendations,
    totalRequired: jobRole.requiredSkills.length,
    metCount,
  });
};
