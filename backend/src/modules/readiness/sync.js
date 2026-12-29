const Profile = require('./models/CareerProfile');
const Role = require('./models/JobRole');
const { recomputeCareerProfile } = require('./services/careerComputationService');
const User = require('../users/user.model');

const targets = {
  'Frontend Developer': 'Frontend Engineer',
  'Backend Developer': 'Backend Engineer',
  'Full Stack Developer': 'Fullstack JavaScript Engineer',
  'Data Analyst': 'Data Analyst',
  'Data Scientist': 'Data Scientist'
};

async function refresh(userId) {
  const profile = await Profile.findOne({ userId });
  if (!profile?.targetRoleId) return;
  const jobRole = await Role.findById(profile.targetRoleId).populate('requiredSkills.skillId').lean();
  if (jobRole) await recomputeCareerProfile({ userId, profile, jobRole });
}

async function configure(userId, role, values = {}) {
  const previous = await Profile.findOne({ userId });
  const update = { ...values };
  const unset = {};
  if (role) {
    update.targetRoleId = role._id;
    update.targetRoleName = role.roleName;
    if (previous && !previous.targetRoleId?.equals(role._id)) {
      // The original report and its role remain available in AssessmentResult.
      for (const field of ['resumeQualityComposite', 'finalResumeScore', 'evaluatedAt',
        'atsScore', 'structureScore', 'keywordScore', 'formattingScore', 'sectionScore',
        'skillMatchScore', 'experienceScore', 'impactScore', 'projectScore', 'consistencyScore',
        'missingSections', 'detectedSkills', 'improvementSuggestions']) unset[field] = 1;
      // Milestones and score deltas are specific to one target.
      update.roadmap = [];
      update.progressHistory = [];
      update.readinessSnapshots = [];
    }
  }
  const profile = await Profile.findOneAndUpdate({ userId }, { $set: update, $unset: unset },
    { upsert: true, returnDocument: 'after', runValidators: true });
  const jobRole = role || (profile.targetRoleId && await Role.findById(profile.targetRoleId).populate('requiredSkills.skillId').lean());
  if (jobRole) {
    await recomputeCareerProfile({ userId, profile, jobRole });
    if (targets[jobRole.roleName]) await User.updateOne({ _id: userId }, { targetRole: targets[jobRole.roleName] });
  }
  return profile;
}

async function onboard(user) {
  const name = Object.keys(targets).find(key => targets[key] === user.targetRole);
  if (!name) return;
  const role = await Role.findOne({ roleName: name }).populate('requiredSkills.skillId').lean();
  if (role) await configure(user.id, role);
}

module.exports = { targets, configure, onboard, refresh };
