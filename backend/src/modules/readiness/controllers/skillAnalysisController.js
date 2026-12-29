const { processSkillAnalysis } = require('../services/skillAnalysisService');

/**
 * POST /api/skill-analysis
 * Receive skill analysis data from the Skill Analysis app
 * and update the unified career profile.
 */
exports.submitSkillAnalysis = async (req, res) => {
  const { skills, missingSkills, resumeQuality } = req.body;
  const userId = req.user.id;

  const result = await processSkillAnalysis(userId, {
    skills,
    missingSkills,
    resumeQuality,
  });

  res.json({
    message: 'Skill analysis processed successfully',
    ...result,
  });
};
