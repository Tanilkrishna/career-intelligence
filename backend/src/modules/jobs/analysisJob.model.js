const mongoose = require('mongoose');

const analysisJobSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  target: { type: String, select: false },
  leaseToken: { type: String, select: false },
  leaseUntil: { type: Date, select: false },
  attempts: { type: Number, default: 0, select: false },
  status: { type: String, enum: ['queued', 'running', 'completed', 'failed'], default: 'queued' },
  currentStep: { type: String },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  metadata: {
    repoCount: { type: Number, default: 0 },
    totalPatterns: { type: Number, default: 0 }
  },
  error: { type: String }
}, { timestamps: true });

analysisJobSchema.index({ userId: 1 });
analysisJobSchema.index({ status: 1, createdAt: 1, _id: 1 });
analysisJobSchema.index({ status: 1, leaseUntil: 1 });
analysisJobSchema.index({ userId: 1, status: 1 }, {
  unique: true, partialFilterExpression: { status: 'running', leaseToken: { $exists: true } }
});
analysisJobSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AnalysisJob', analysisJobSchema);
