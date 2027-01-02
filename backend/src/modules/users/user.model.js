const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  opportunities: { type: [mongoose.Schema.Types.Mixed], default: undefined, select: false },
  trackerRevision: { type: Number, select: false },
  accessRole: { type: String, enum: ['candidate', 'recruiter', 'admin'], default: 'candidate' },
  sessionVersion: { type: Number, default: 0 },
  suspended: { type: Boolean, default: false },
  organization: String,
  application: { type: mongoose.Schema.Types.Mixed, select: false },
  accessLog: { type: [mongoose.Schema.Types.Mixed], select: false },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String },
  fullName: String,
  stage: String,
  socialId: {type:String, unique:true, sparse:true, select:false},
  githubId: { type: String, sparse: true, unique: true },
  careerGoal: { type: String, enum: ['learn','apply','switch','improve'], default: 'learn' },
  targetRole: { type: String, default: null },
  techStack: { type: String, enum: ['frontend', 'backend', 'fullstack', 'custom'], default: null },
  customTechnologies: [{ type: String }],
  experienceLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: null },
  dailyTime: { type: Number, default: 0 }, // minutes per day
  username: { type: String, unique: true, sparse: true },
  streakCount: { type: Number, default: 0 },
  lastActivityDate: { type: Date },
  projectsCompleted: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
