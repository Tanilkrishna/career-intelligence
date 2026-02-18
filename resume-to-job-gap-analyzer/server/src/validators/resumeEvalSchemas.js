const { z } = require('zod');

// Text-only evaluation schema (used when no file is uploaded)
const evaluateTextSchema = z.object({
  inputType: z.enum(['upload', 'text']).default('text'),
  resumeText: z.string().min(50, 'Resume text must be at least 50 characters').max(50000, 'Resume text too long'),
  fileName: z.string().max(255).optional(),
  targetRoleId: z.string().optional(),
}).strict();

module.exports = { evaluateSchema: evaluateTextSchema };
