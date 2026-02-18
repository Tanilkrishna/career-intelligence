const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema({
  category: { type: String, enum: ['ats', 'structure', 'keyword', 'experience', 'impact', 'project', 'consistency', 'formatting'], required: true },
  severity: { type: String, enum: ['critical', 'warning', 'info'], required: true },
  message: { type: String, required: true },
  suggestion: { type: String, default: '' },
}, { _id: false });

const resumeEvaluationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  inputType: { type: String, enum: ['upload', 'text'], required: true },
  resumeText: { type: String, required: true },
  fileName: { type: String },
  resumeHash: { type: String },
  contentUnchanged: { type: Boolean, default: false },
  sectionScore: { type: Number, required: true, min: 0, max: 100 },
  atsScore: { type: Number, required: true, min: 0, max: 100 },
  skillMatchScore: { type: Number, required: true, min: 0, max: 100 },
  experienceScore: { type: Number, required: true, min: 0, max: 100 },
  impactScore: { type: Number, required: true, min: 0, max: 100 },
  projectScore: { type: Number, required: true, min: 0, max: 100 },
  consistencyScore: { type: Number, required: true, min: 0, max: 100 },
  finalScore: { type: Number, required: true, min: 0, max: 100 },
  structureScore: { type: Number, min: 0, max: 100 },
  keywordScore: { type: Number, min: 0, max: 100 },
  formattingScore: { type: Number, min: 0, max: 100 },
  overallScore: { type: Number, min: 0, max: 100 },
  issues: [issueSchema],
  detectedSections: [{ type: String }],
  missingSections: [{ type: String }],
  detectedSkills: [{ type: String }],
  detectedKeywords: [{ type: String }],
  missingKeywords: [{ type: String }],
  improvementSuggestions: [{ type: String }],
  wordCount: { type: Number, default: 0 },
  bulletPointCount: { type: Number, default: 0 },
  scoreExplanations: [{
    dimension: { type: String, required: true },
    score: { type: Number, required: true },
    reason: { type: String, required: true },
    suggestions: [{ type: String }],
    _id: false,
  }],
  interpretation: {
    label: { type: String, default: '' },
    description: { type: String, default: '' },
  },
}, { timestamps: true });

resumeEvaluationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ResumeEvaluation', resumeEvaluationSchema);
