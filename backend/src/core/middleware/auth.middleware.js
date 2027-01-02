const posthog = require('../posthog');
const jwt = require('../../shared/utils/jwt');
const User = require('../../modules/users/user.model');

function authorize(...roles) {
  return async (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    let token;
    try {
      const header = req.headers.authorization || '';
      if (!header.startsWith('Bearer ')) throw Error();
      token = jwt.verifyToken(header.slice(7));
      if (typeof token.id !== 'string' || !/^[a-f0-9]{24}$/i.test(token.id)) throw Error();
    } catch {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    const user = await User.findById(token.id).select('email sessionVersion accessRole organization suspended');
    if (!user || user.suspended || user.sessionVersion !== (token.version ?? 0)) {
      return res.status(401).json({ code: 'SESSION_CHANGED', message: 'Account access changed. Sign in again.' });
    }
    if (!roles.includes(user.accessRole)) return res.status(403).json({ message: 'Access denied' });
    req.user = { id: user.id, email: user.email, role: user.accessRole, org: user.organization, version: user.sessionVersion };
    if (posthog) return posthog.withContext({ distinctId: String(req.user.id) }, next);
    next();
  };
}
module.exports = authorize('candidate');
module.exports.authorize = authorize;
