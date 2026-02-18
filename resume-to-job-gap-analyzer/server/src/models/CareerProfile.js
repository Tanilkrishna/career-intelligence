const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema({
  title: { type: String, required: true },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date },
}, { _id: true });

const phaseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  order: { type: Number, required: true },
  duration: { type: String, required: true },
  skills: [{ type: String }],
  milestones: [milestoneSchema],
  projects: [{ type: String }],
  status: { type: String, enum: ['locked', 'active', 'completed'], default: 'locked' },
}, { _id: true });

const progressEntrySchema = new mongoose.Schema({
  skillName: { type: String, required: true },
  previousLevel: { type: String },
  newLevel: { type: String, required: true },
  notes: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
}, { _id: true });

const readinessSnapshotSchema = new mongoose.Schema({
  overall: { type: Number, required: true },
  breakdown: {
    skillCoverage: { type: Number, default: 0 },
    projectRelevance: { type: Number, default: 0 },
    experienceWeight: { type: Number, default: 0 },
    resumeQuality: { type: Number, default: 0 },
  },
  interpretation: { type: String },
  createdAt: { type: Date, default: Date.now },
}, { _id: false });

const careerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  targetRoleId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobRole' },
  targetRoleName: { type: String, default: '' },
  readinessScore: { type: Number, default: 0 },
  readinessBreakdown: {
    skillCoverage: { type: Number, default: 0 },
    projectRelevance: { type: Number, default: 0 },
    experienceWeight: { type: Number, default: 0 },
    resumeQuality: { type: Number, default: 0 },
  },
  interpretation: { type: String, default: 'Not Assessed' },
  roadmap: [phaseSchema],
  progressHistory: [progressEntrySchema],
  estimatedTotalWeeks: { type: Number, default: 0 },
  currentPhase: { type: Number, default: 0 },
  completionPercentage: { type: Number, default: 0 },
  yearsExperience: { type: Number, default: 0 },
  projectCount: { type: Number, default: 0 },
  resumeQualityScore: { type: Number, default: 5, min: 1, max: 10 },
  atsScore: { type: Number, default: 0, min: 0, max: 100 },
  structureScore: { type: Number, default: 0, min: 0, max: 100 }, // Alias for sectionScore — kept for backward compatibility
  keywordScore: { type: Number, default: 0, min: 0, max: 100 }, // Alias for skillMatchScore — kept for backward compatibility
  formattingScore: { type: Number, default: 0, min: 0, max: 100 }, // Alias for consistencyScore — kept for backward compatibility
  resumeQualityComposite: { type: Number, default: 0, min: 0, max: 100 }, // Alias for finalResumeScore — kept for backward compatibility
  lastValidatedAt: { type: Date },
  sectionScore: { type: Number, default: 0, min: 0, max: 100 },
  skillMatchScore: { type: Number, default: 0, min: 0, max: 100 },
  experienceScore: { type: Number, default: 0, min: 0, max: 100 },
  impactScore: { type: Number, default: 0, min: 0, max: 100 },
  projectScore: { type: Number, default: 0, min: 0, max: 100 },
  consistencyScore: { type: Number, default: 0, min: 0, max: 100 },
  finalResumeScore: { type: Number, default: 0, min: 0, max: 100 },
  detectedSkills: [{ type: String }],
  missingSections: [{ type: String }],
  improvementSuggestions: [{ type: String }],
  evaluatedAt: { type: Date },
  readinessSnapshots: [readinessSnapshotSchema],
}, { timestamps: true });

module.exports = mongoose.model('CareerProfile', careerProfileSchema);
