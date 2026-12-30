const User = require('../users/user.model');
const AppError = require('../../core/AppError');
const bcrypt = require('bcryptjs');
const jwtUtils = require('../../shared/utils/jwt');

function publicAccount(user) {
  const {
    email,
    fullName,
    stage,
    targetRole,
    careerGoal,
    accessRole,
    dailyTime,
    experienceLevel,
    techStack,
    customTechnologies,
  } = user;
  return {
    id: user._id,
    email,
    fullName,
    stage,
    targetRole,
    careerGoal,
    accessRole,
    dailyTime,
    experienceLevel,
    techStack,
    customTechnologies,
  };
}

exports.byEmail = (email) => User.findOne({ email }).collation({ locale: 'en', strength: 2 });

exports.session = (user) => {
  if (user.suspended) throw new AppError('Account unavailable', 403);
  const payload = { id: user._id, email: user.email, version: user.sessionVersion };
  return {
    user: publicAccount(user),
    accessToken: jwtUtils.signAccessToken(payload),
    refreshToken: jwtUtils.signRefreshToken(payload),
  };
};

exports.create = async (fields) => {
  if (await exports.byEmail(fields.email)) throw new AppError('User already exists', 400);
  try {
    const username = fields.email.split('@')[0] + require('node:crypto').randomUUID();
    return exports.session(await User.create({ ...fields, username }));
  } catch (error) {
    if (error.code === 11000) throw new AppError('User already exists', 400);
    throw error;
  }
};

exports.register = async (email, password, profile) =>
  exports.create({ ...profile, email, passwordHash: await bcrypt.hash(password, 10) });

exports.login = async (email, password) => {
  const user = await exports.byEmail(email);
  if (!user?.passwordHash || user.suspended || !(await bcrypt.compare(password, user.passwordHash)))
    throw new AppError('Invalid email or password', 401);
  return exports.session(user);
};

exports.refresh = async (token) => {
  if (!token) {
    throw new AppError('Refresh token required', 401);
  }

  try {
    const decoded = jwtUtils.verifyRefreshToken(token);

    // Ensure user still exists
    const user = await User.findById(decoded.id);
    if (!user || user.suspended || (decoded.version ?? 0) !== user.sessionVersion) {
      throw new AppError('User no longer exists', 401);
    }

    const payload = { id: user._id, email: user.email, version: user.sessionVersion };
    const accessToken = jwtUtils.signAccessToken(payload);

    return accessToken;
  } catch (error) {
    throw new AppError('Invalid or expired refresh token', 401);
  }
};
