const mongoose = require('mongoose');

const userSkillSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skillId: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
  claimedLevel: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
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
  score: { type: Number, min: 0, max: 100, default: null },
  confidence: { type: Number, min: 0, max: 1, default: 0 },
  evidence: [{
    source: { type: String, enum: ['github', 'dependency', 'code_patterns', 'manual', 'challenge', 'endorsement'] },
    rawScore: Number,
    metadata: mongoose.Schema.Types.Mixed
  }],
  lastEvaluatedAt: { type: Date, default: Date.now }
}, { timestamps: true, optimisticConcurrency: true });

// Ensure a user has only one evaluation per skill
userSkillSchema.index({ userId: 1, skillId: 1 }, { unique: true });

module.exports = mongoose.model('UserSkill', userSkillSchema);
