const Skill = require('../../skills/skill.model');
const UserSkill = require('../../skills/userSkill.model');
const CareerProfile = require('../models/CareerProfile');
const JobRole = require('../models/JobRole');
const { recomputeCareerProfile } = require('./careerComputationService');

const LEVEL_MAP = {
  1: 'beginner',
  2: 'beginner',
  3: 'intermediate',
  4: 'intermediate',
  5: 'advanced',
  6: 'advanced',
  7: 'advanced',
  8: 'advanced',
  9: 'advanced',
  10: 'advanced',
};

/**
 * Process incoming skill analysis data from the Skill Analysis app.
 * Maps numeric skill scores (1-10) to beginner/intermediate/advanced levels,
 * upserts UserSkill documents, and optionally recalculates career profile.
 */
async function processSkillAnalysis(userId, { skills, missingSkills, resumeQuality }) {
  const results = [];

  // Process each skill from the analysis
  for (const [skillName, score] of Object.entries(skills || {})) {
    // Find or skip skill
    const skillDoc = await Skill.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(skillName)}$`, 'i') },
    });
    if (!skillDoc) continue;

    const level = LEVEL_MAP[Math.min(Math.max(score, 1), 10)] || 'beginner';

    const userSkill = await UserSkill.findOneAndUpdate(
      { userId, skillId: skillDoc._id },
      {
        claimedLevel: level,
        $setOnInsert: { verifiedLevel: 'unverified' },
      },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
    );

    results.push({
      skillName: skillDoc.name,
      skillId: skillDoc._id.toString(),
      level,
      score,
    });
  }

  // Update career profile resume quality if provided
  if (resumeQuality !== undefined) {
    await CareerProfile.findOneAndUpdate(
      { userId },
      {
        userId,
        resumeQualityScore: Math.max(1, Math.min(10, resumeQuality)),
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
  }

  // Recalculate career profile if target role is set
  const profile = await CareerProfile.findOne({ userId });
  if (profile && profile.targetRoleId) {
    const jobRole = await JobRole.findById(profile.targetRoleId)
      .populate('requiredSkills.skillId')
      .lean();

    if (jobRole) {
      await recomputeCareerProfile({ userId, profile, jobRole });
    }
  }

  return {
    processedSkills: results,
    missingSkills: missingSkills || [],
    resumeQuality: resumeQuality || null,
    profileUpdated: !!(profile && profile.targetRoleId),
  };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { processSkillAnalysis };
