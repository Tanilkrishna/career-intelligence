const jwt = require('jsonwebtoken');
const { randomBytes } = require('node:crypto');

let secret = process.env.JWT_SECRET;
if (!secret || Buffer.byteLength(secret) < 32) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Configure JWT_SECRET with at least 32 random bytes.');
  }
  secret = randomBytes(32);
  console.warn('Using an ephemeral JWT key. Restarting the server will end local sessions.');
}

const options = { algorithm: 'HS256' };
exports.signAccessToken = payload =>
  jwt.sign(payload, secret, { ...options, audience: 'api', expiresIn: '15m' });
exports.signRefreshToken = payload =>
  jwt.sign(payload, secret, { ...options, audience: 'refresh', expiresIn: '7d' });
exports.verifyToken = token => jwt.verify(token, secret, { algorithms: ['HS256'], audience: 'api' });
exports.verifyRefreshToken = token => jwt.verify(token, secret, { algorithms: ['HS256'], audience: 'refresh' });
