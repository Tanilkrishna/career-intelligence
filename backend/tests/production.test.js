const test = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('../src/production');
const base = {
  JWT_SECRET: require('node:crypto').randomBytes(32).toString('hex'),
  FRONTEND_URL: 'https://career.example.org',
  SUPABASE_DB_URL: 'postgresql://localhost/ci',
};
test('production requires explicit secrets, database and HTTPS origin', () => {
  validate(base);
  for (const [key, value] of Object.entries({
    JWT_SECRET: 'x'.repeat(32),
    FRONTEND_URL: 'http://localhost:5000',
    SUPABASE_DB_URL: '',
    PORT: '70000',
    TRUST_PROXY_HOPS: 'true',
    OAUTH_GOOGLE_ID: 'partial',
  }))
    assert.throws(() => validate({ ...base, [key]: value }), new RegExp(key));
});
test('OAuth callbacks use the configured UI origin', () => {
  const config = { ...base, OAUTH_GITHUB_ID: 'test', OAUTH_GITHUB_SECRET: 'test' };
  assert.throws(
    () => validate({ ...config, OAUTH_API_URL: 'https://wrong.example.org/api/v1' }),
    /OAUTH_API_URL/,
  );
  validate({ ...config, OAUTH_API_URL: base.FRONTEND_URL + '/api/v1' });
});
