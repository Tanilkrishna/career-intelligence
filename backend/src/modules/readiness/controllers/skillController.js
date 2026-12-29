const mongoose = require('mongoose');
const Skill = require('../../skills/skill.model');
const UserSkill = require('../../skills/userSkill.model');

exports.getAllSkills = async (req, res) => {
  const skills = await Skill.find().lean();
  res.json(skills);
};

exports.declareSkill = async (req, res) => {
  const { skillId, claimedLevel } = req.body;

  if (!mongoose.Types.ObjectId.isValid(skillId)) {
    return res.status(400).json({ message: 'Invalid skillId' });
  }

  const skill = await Skill.findById(skillId);
  if (!skill) {
    return res.status(404).json({ message: 'Skill not found' });
  }

  const userSkill = await UserSkill.findOneAndUpdate(
    { userId: req.user.id, skillId },
    { claimedLevel },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
  );

  res.json(userSkill);
};

exports.getUserSkills = async (req, res) => {
  const userSkills = await UserSkill.find({ userId: req.user.id }).populate('skillId').lean();
  res.json(userSkills);
};
