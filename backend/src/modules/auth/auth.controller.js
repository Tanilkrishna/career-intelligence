const authService = require('./auth.service');
const catchAsync = require('../../core/catchAsync');
const { successResponse } = require('../../shared/response');
const { z } = require('zod');
const AppError = require('../../core/AppError');
const posthog = require('../../core/posthog');

const authSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6)
});

const setRefreshCookie = (res, token) => {
  const isProd = process.env.NODE_ENV === 'production';
  
  const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/', // Ensure it's available for all routes
  };

  res.cookie('refreshToken', token, cookieOptions);
};

exports.setRefreshCookie = setRefreshCookie;
exports.profile = z.object({
  fullName:z.string().trim().min(1).max(90),
  stage:z.enum(['Student','Job seeker','Working professional','Recruiter'])
});

exports.register = catchAsync(async (req, res) => {
  const parsed = authSchema.merge(exports.profile.partial()).safeParse(req.body);
  if (!parsed.success) {
    throw new AppError('Invalid email or password format', 400);
  }

  const { email, password } = parsed.data;
  const { user, accessToken, refreshToken } = await authService.register(email, password, exports.profile.partial().parse(parsed.data));

  setRefreshCookie(res, refreshToken);

  posthog?.capture({ distinctId: String(user.id), event: 'user_signed_up' });

  return successResponse(res, 201, { user, accessToken }, 'Registration successful');
});

exports.login = catchAsync(async (req, res) => {
  const parsed = authSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError('Invalid email or password format', 400);
  }

  const { email, password } = parsed.data;
  
  
  const { user, accessToken, refreshToken } = await authService.login(email, password);

  setRefreshCookie(res, refreshToken);

  posthog?.capture({ distinctId: String(user.id), event: 'user_logged_in' });

  return successResponse(res, 200, { user, accessToken }, 'Login successful');
});

exports.refresh = catchAsync(async (req, res) => {
  const token = req.cookies?.refreshToken;
  
  const accessToken = await authService.refresh(token);

  return successResponse(res, 200, { accessToken }, 'Token refreshed');
});

exports.logout = catchAsync(async (req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('refreshToken', 'logout', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    expires: new Date(Date.now() + 5 * 1000) // expires immediately
  });

  return successResponse(res, 200, null, 'Logout successful');
});
