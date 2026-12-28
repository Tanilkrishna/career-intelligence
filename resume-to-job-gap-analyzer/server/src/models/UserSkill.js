const mongoose = require('mongoose');

const userSkillSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    skillId: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
    claimedLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      required: true,
    },
    verifiedLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'unverified'],
      default: 'unverified',
    },
    topicScores: {
      type: Map,
      of: Number,
    },
    pendingQuestions: { type: [String], default: undefined, select: false },
    pendingLevel: { type: String, select: false },
    lastTestedAt: { type: Date },
    resumeMentioned: { type: Boolean, default: false },
    resumeMentionedAt: { type: Date },
  },
  { timestamps: true }
);

userSkillSchema.index({ userId: 1, skillId: 1 }, { unique: true });

module.exports = mongoose.model('UserSkill', userSkillSchema);
