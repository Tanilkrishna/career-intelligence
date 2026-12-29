const { z } = require('zod');

const declareSkillSchema = z.object({
  skillId: z.string().min(1, 'skillId is required'),
  claimedLevel: z.enum(['beginner', 'intermediate', 'advanced'], {
    errorMap: () => ({ message: 'claimedLevel must be beginner, intermediate, or advanced' }),
  }),
});

const submitTestSchema = z.object({
  skillId: z.string().min(1, 'skillId is required'),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedAnswer: z.number().int().min(0).max(3),
      })
    )
    .min(1, 'answers array must not be empty').max(10),
});

const skillAnalysisSchema = z.object({
  skills: z.record(z.string().trim().min(1).max(80), z.number().int().min(1).max(10)).refine(obj => Object.keys(obj).length > 0, {
    message: 'skills object must not be empty',
  }),
  missingSkills: z.array(z.string()).optional(),
  resumeQuality: z.number().min(1).max(10).optional(),
});

module.exports = { declareSkillSchema, submitTestSchema, skillAnalysisSchema };
