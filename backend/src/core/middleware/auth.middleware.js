const jwtUtils = require('../../shared/utils/jwt');
const posthog = require('../posthog');

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwtUtils.verifyToken(token);
    req.user = decoded; // { id, email }
    // The verified user id overrides the client-supplied tracing header for the rest of the request
    if (posthog) {
      posthog.withContext({ distinctId: String(decoded.id) }, () => next());
    } else {
      next();
    }
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};
