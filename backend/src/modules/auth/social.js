const router = require('express').Router();
const mongoose = require('mongoose');
const { randomBytes, createHash } = require('node:crypto');
const { z } = require('zod');
const User = require('../users/user.model');
const auth = require('./auth.service');
const { profile, setRefreshCookie } = require('./auth.controller');
const wrap = require('../../core/catchAsync');
const { successResponse } = require('../../shared/response');
const AppError = require('../../core/AppError');

const providers = {
  google: [
    'https://accounts.google.com/o/oauth2/v2/auth',
    'https://oauth2.googleapis.com/token',
    'https://openidconnect.googleapis.com/v1/userinfo',
  ],
  linkedin: [
    'https://www.linkedin.com/oauth/v2/authorization',
    'https://www.linkedin.com/oauth/v2/accessToken',
    'https://api.linkedin.com/v2/userinfo',
  ],
  github: [
    'https://github.com/login/oauth/authorize',
    'https://github.com/login/oauth/access_token',
    'https://api.github.com/user',
  ],
};
const Flow = mongoose.model(
  'SocialFlow',
  new mongoose.Schema({
    _id: String,
    provider: String,
    mode: String,
    hiring: Boolean,
    nonce: String,
    socialId: String,
    email: String,
    expires: { type: Date, expires: 0 },
  }),
);
const random = () => randomBytes(32).toString('hex');
const digest = (value) => createHash('sha256').update(value).digest('hex');
const cookie = { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production' || process.env.OAUTH_API_URL?.startsWith('https://') === true };
async function save(res, fields) {
  const key = random();
  await Flow.create({ ...fields, _id: digest(key), expires: new Date(Date.now() + 600000) });
  res.cookie('ciFlow', key, { ...cookie, maxAge: 600000 });
}
function lookup(req) {
  return { _id: digest(req.cookies?.ciFlow || ''), expires: { $gt: new Date() } };
}
function config(provider) {
  if (!Object.hasOwn(providers, provider)) return;
  const prefix = 'OAUTH_' + provider.toUpperCase();
  const client_id = process.env[prefix + '_ID'],
    client_secret = process.env[prefix + '_SECRET'];
  const base = process.env.OAUTH_API_URL;
  if (client_id && client_secret && base && process.env.FRONTEND_URL)
    return { client_id, client_secret, redirect_uri: base + '/auth/social/' + provider + '/callback' };
}
async function json(url, options) {
  const response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw Error('Provider unavailable');
  return response.json();
}
async function identity(provider, code) {
  const [, token, info] = providers[provider];
  const { access_token } = await json(token, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({ ...config(provider), grant_type: 'authorization_code', code }),
  });
  if (!access_token) throw Error('Missing token');
  const options = { headers: { Authorization: 'Bearer ' + access_token, Accept: 'application/json' } };
  const user = await json(info, options);
  let sub = user.sub,
    email = user.email_verified === true && user.email;
  if (provider === 'github') {
    sub = user.id;
    const emails = await json(info + '/emails', options);
    email = emails.find((item) => item.primary === true && item.verified === true)?.email;
  }
  if (!sub) throw Error('Missing identity');
  return { socialId: provider + ':' + sub, email: z.string().trim().toLowerCase().email().parse(email) };
}
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.get('/', (req, res) => res.json(Object.keys(providers).filter(config)));
router.get(
  '/:provider/start',
  wrap(async (req, res) => {
    const { provider } = req.params;
    const settings = config(provider);
    if (!settings) return res.sendStatus(503);
    const { client_id, redirect_uri } = settings;
    const nonce = random();
    await save(res, {
      nonce,
      provider,
      mode: req.query.mode === 'register' ? 'register' : 'login',
      hiring: req.query.intent === 'hiring',
    });
    const params = new URLSearchParams({
      client_id,
      redirect_uri,
      state: nonce,
      response_type: 'code',
      scope: provider === 'github' ? 'read:user user:email' : 'openid profile email',
    });
    res.redirect(providers[provider][0] + '?' + params);
  }),
);
router.get(
  '/:provider/callback',
  wrap(async (req, res) => {
    const { provider } = req.params;
    if (!config(provider) || typeof req.query.state !== 'string') return res.sendStatus(400);
    if (!req.cookies?.ciFlow) {
      if (!req.get('accept')?.includes('text/html')) return res.sendStatus(400);
      return res.redirect(new URL('/login?social=expired', process.env.FRONTEND_URL).href);
    }
    const flow = await Flow.findOneAndDelete({ ...lookup(req), provider, nonce: req.query.state });
    if (!flow) return res.sendStatus(400);
    const go = (page, status) =>
      res.redirect(
        new URL(
          '/' + page + '?social=' + status + (flow.hiring ? '&intent=hiring' : ''),
          process.env.FRONTEND_URL,
        ).href,
      );
    if (req.query.error === 'access_denied') return go(flow.mode, 'cancelled');
    if (typeof req.query.code !== 'string') return go(flow.mode, 'failed');
    let account;
    try {
      account = await identity(provider, req.query.code);
    } catch {
      return go(flow.mode, 'failed');
    }
    const existing = await User.findOne({ socialId: account.socialId });
    if (existing ? flow.mode === 'register' : await auth.byEmail(account.email))
      return go('login', 'duplicate');
    const mode = existing ? 'login' : 'register';
    await save(res, { ...account, mode, provider });
    go(mode, 'pending');
  }),
);
router.get(
  '/pending',
  wrap(async (req, res) => {
    const flow = await Flow.findOne({ ...lookup(req), socialId: { $exists: true } });
    if (!flow) return res.sendStatus(410);
    res.json({ email: flow.email, mode: flow.mode });
  }),
);
router.post(
  '/finish',
  wrap(async (req, res) => {
    if (!req.is('application/json')) return res.sendStatus(415);
    const pending = { ...lookup(req), socialId: { $exists: true } };
    const details = profile.safeParse(req.body);
    // Invalid profile submissions must never consume a registration flow.
    const flow = await Flow.findOneAndDelete(details.success ? pending : { ...pending, mode: 'login' });
    if (!flow && !details.success && await Flow.exists({ ...pending, mode: 'register' })) {
      throw new AppError('Complete your profile', 400);
    }
    if (!flow) return res.sendStatus(410);
    res.clearCookie('ciFlow', cookie);
    const { email, socialId } = flow;
    let result;
    if (flow.mode === 'login') {
      const user = await User.findOne({ socialId });
      if (!user) throw new AppError('Account unavailable', 403);
      result = auth.session(user);
    } else {
      result = await auth.create({ ...details.data, email, socialId });
    }
    setRefreshCookie(res, result.refreshToken);
    return successResponse(res, 200, { user: result.user, accessToken: result.accessToken }, 'Signed in');
  }),
);
module.exports = router;
