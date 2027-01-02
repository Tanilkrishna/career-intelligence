const posthog = require('../../core/posthog');
const z = require('zod');
const userService = require('./user.service');
const catchAsync = require('../../core/catchAsync');
const { successResponse } = require('../../shared/response');

const onboardingSchema = z.object({
  careerGoal: z.enum(['learn','apply','switch','improve']).optional(),
  targetRole: z.string().min(2, "Target role must be at least 2 characters long"),
  techStack: z.enum(['frontend', 'backend', 'fullstack', 'custom']),
  customTechnologies: z.array(z.string()).optional().default([]),
  experienceLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  dailyTime: z.number().min(5, "Minimum 5 minutes required")
});

exports.getMe = catchAsync(async (req, res) => {
  const userId = req.user.id; 
  
  const user = await userService.getUserProfile(userId);
  return successResponse(res, 200, user, 'User profile retrieved successfully');
});

exports.updateOnboarding = catchAsync(async (req, res) => {
  const parsedData = onboardingSchema.parse(req.body);
  const userId = req.user.id;

  const user = await userService.updateOnboarding(userId, parsedData);
  posthog?.capture({
    event: 'onboarding_completed',
    properties: {
      target_role: parsedData.targetRole,
      experience_level: parsedData.experienceLevel,
      daily_time_minutes: parsedData.dailyTime,
      $set: { target_role: parsedData.targetRole }
    }
  });
  await require('../readiness/sync').onboard(user);
  return successResponse(res, 200, user, 'Onboarding completed successfully');
});

exports.getPublicProfile = catchAsync(async (req, res) => {
  const { username } = req.params;
  const profileData = await userService.getPublicProfile(username);
  return successResponse(res, 200, profileData, 'Public profile retrieved successfully');
});
