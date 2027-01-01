const fs = require('node:fs');
const path = require('node:path');

function validate(env) {
  const fail = (key) => {
    throw new Error('Invalid or missing production setting: ' + key);
  };
  if (
    !env.JWT_SECRET ||
    Buffer.byteLength(env.JWT_SECRET.trim()) < 32 ||
    new Set(env.JWT_SECRET).size < 8 ||
    /change.?me|placeholder|example/i.test(env.JWT_SECRET)
  )
    fail('JWT_SECRET');
  if (
    !/^https:\/\//.test(env.FRONTEND_URL) ||
    !URL.canParse(env.FRONTEND_URL) ||
    new URL(env.FRONTEND_URL).origin !== env.FRONTEND_URL
  )
    fail('FRONTEND_URL');
  const url = require('./db/url')(env);
  if (!/^postgres(ql)?:\/\//.test(url) || !URL.canParse(url))
    fail('SUPABASE_DB_URL');
  if (env.PORT && (!/^\d+$/.test(env.PORT) || +env.PORT > 65535 || +env.PORT < 1)) fail('PORT');
  if (!/^[0-5]$/.test(env.TRUST_PROXY_HOPS ?? '0')) fail('TRUST_PROXY_HOPS');
  for (const name of ['GOOGLE', 'GITHUB', 'LINKEDIN']) {
    const prefix = 'OAUTH_' + name;
    const id = env[prefix + '_ID']?.trim();
    const secret = env[prefix + '_SECRET']?.trim();
    if (Boolean(id) !== Boolean(secret)) fail(prefix + '_ID and ' + prefix + '_SECRET');
    if (id && env.OAUTH_API_URL !== env.FRONTEND_URL + '/api/v1') fail('OAUTH_API_URL');
  }
  if (env.SERVE_UI === '1' && !fs.existsSync(path.resolve(__dirname, '../../frontend/dist/index.html')))
    fail('frontend build');
}
module.exports = { validate };
