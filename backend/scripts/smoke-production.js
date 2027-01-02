// Run against a disposable local PostgreSQL cluster. No app credentials are inherited.
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: sleep } = require('node:timers/promises');
const { randomBytes } = require('node:crypto');
const assert = require('node:assert/strict');
const { poolFor } = require('../src/db/postgres');
const { resolve } = require('node:path');
const { readFileSync } = require('node:fs');

async function smoke() {
  const target = new URL(process.env.PG_TEST_ADMIN_URL);
  assert.ok(['127.0.0.1', 'localhost'].includes(target.hostname));
  assert.ok(
    !target.search || (target.searchParams.size === 1 && target.searchParams.get('host')?.startsWith('/')),
  );
  const name = 'smoke_' + randomBytes(10).toString('hex');
  const admin = poolFor(target.href);
  const port = process.env.SMOKE_PORT || '5189';
  const origin = 'https://career.example.org';
  let child,
    created = false,
    pool;
  try {
    await admin.query('create database ' + name);
    created = true;
    target.pathname = '/' + name;
    pool = poolFor(target.href);
    await pool.query(
      readFileSync(resolve(__dirname, '../../supabase/migrations/202701010001_career.sql'), 'utf8'),
    );
    child = spawn(process.execPath, ['src/server.js'], {
      cwd: resolve(__dirname, '..'),
      stdio: 'inherit',
      env: {
        PATH: process.env.PATH,
        NODE_ENV: 'production',
        SERVE_UI: '1',
        PORT: port,
        HOST: '127.0.0.1',
        SUPABASE_DB_URL: target.href,
        FRONTEND_URL: origin,
        JWT_SECRET: randomBytes(48).toString('hex'),
      },
    });
    const get = (route, options) =>
      fetch('http://127.0.0.1:' + port + route, { signal: AbortSignal.timeout(5000), ...options });
    for (let i = 0; i < 120; i++) {
      assert.equal(child.exitCode, null);
      if (
        await get('/api/v1/ready').then(
          (r) => r.ok,
          () => false,
        )
      )
        break;
      await sleep(500);
    }
    assert.equal((await get('/api/v1/ready')).status, 200);
    for (const link of ['/terms', '/privacy', '/dashboard/tracker', '/recruiters']) {
      const page = await get(link, { headers: { accept: 'text/html' } });
      assert.equal(page.status, 200);
      assert.ok((await page.text()).includes('Career Intelligence'));
    }
    const ui = await get('/dashboard/gaps', { headers: { accept: 'text/html' } });
    const body = await ui.text();
    assert.ok(body.includes('Career Intelligence'));
    assert.match(ui.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    const asset = body.match(/src="(\/assets\/[^"]+\.js)"/)[1];
    assert.match((await get(asset)).headers.get('cache-control'), /immutable/);
    assert.equal((await get('/api/v1/missing')).status, 404);
    assert.equal((await get('/assets/missing.js')).status, 404);
    assert.equal(
      (await get('/api/v1/auth/social', { headers: { origin: 'https://wrong.example.org' } })).status,
      403,
    );
    const auth = (action, data, cookie) =>
      get('/api/v1/auth/' + action, {
        method: 'POST',
        headers: { origin, 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
        body: JSON.stringify(data),
      });
    const user = {
      email: 'release@example.org',
      password: randomBytes(24).toString('hex'),
      fullName: 'Test Account',
      stage: 'Student',
    };
    const registration = await auth('register', user);
    assert.equal(registration.status, 201);
    const login = await auth('login', user);
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie');
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(cookie.includes(flag));
    const refresh = await auth('refresh', {}, cookie.split(';')[0]);
    assert.equal(refresh.status, 200);
    const token = (await refresh.json()).data.accessToken;
    assert.equal(
      (await get('/api/v1/users/me', { headers: { Authorization: 'Bearer ' + token } })).status,
      200,
    );
    const tracker = '/api/v1/users/me/tracker';
    assert.equal((await get(tracker)).status, 401);
    const headers = { Authorization: 'Bearer ' + token, origin, 'Content-Type': 'application/json' };
    const saved = await get(tracker, { method: 'POST', headers,
      body: JSON.stringify({ title: 'Example role', company: 'Example', url: 'https://example.org/role' }) });
    assert.equal(saved.status, 201);
    const [item] = await saved.json();
    assert.equal(item.stage, 'Saved');
    assert.equal((await get(tracker + '/' + item.id, { method: 'DELETE', headers })).status, 200);
    assert.equal((await get('/api/v1/users/me')).status, 401);
    assert.equal((await auth('logout', {}, cookie.split(';')[0])).status, 200);
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    assert.equal((await exited)[0], 0);
    console.log('Production smoke passed');
  } finally {
    if (child && child.exitCode === null && !child.signalCode) {
      child.kill('SIGKILL');
      await once(child, 'exit');
    }
    await pool?.end();
    if (created) await admin.query('drop database ' + name);
    await admin.end();
  }
}
smoke().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
