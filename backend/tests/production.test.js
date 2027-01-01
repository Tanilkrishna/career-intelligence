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
test('Supabase URI aliases work while explicit database overrides take precedence', () => {
  const url = require('../src/db/url');
  for (const name of ['SUPABASE_URI', 'supabase_uri']) {
    const config = { ...base, SUPABASE_DB_URL: '', [name]: base.SUPABASE_DB_URL };
    validate(config);
    assert.equal(url(config), base.SUPABASE_DB_URL);
    assert.equal(url({ ...config, SUPABASE_DB_URL: 'postgres://localhost/test' }), 'postgres://localhost/test');
    assert.throws(() => validate({ ...config, [name]: 'https://example.com' }), /SUPABASE_DB_URL/);
  }
});
