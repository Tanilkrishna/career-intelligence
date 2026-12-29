const { z } = require('zod');

const upsertProfileSchema = z.object({
  targetRoleId: z.string().optional(),
  yearsExperience: z.number().finite().min(0).max(50).optional(),
  projectCount: z.number().int().min(0).max(100).optional(),
  resumeQualityScore: z.number().min(1).max(10).optional(),
}).strict();

const updateProgressSchema = z.object({
  phaseIndex: z.number().int().min(0),
  milestoneIndex: z.number().int().min(0),
  completed: z.boolean(),
  notes: z.string().max(500).optional(),
}).strict();

module.exports = { upsertProfileSchema, updateProgressSchema };
