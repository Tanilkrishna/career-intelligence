const request = require('supertest');
const { setup, teardown, clearDB } = require('./setup');
const createApp = require('./app');

let app;

beforeAll(async () => {
  await setup();
  app = createApp();
});

afterAll(async () => {
  await teardown();
});

beforeEach(async () => {
  await clearDB();
});

describe('POST /api/v1/auth/register', () => {
  it('registers a new user and returns a token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data.user).toHaveProperty('email', 'test@example.com');
  });

  it('rejects duplicate email', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'test@example.com', password: 'password123' });

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'test@example.com', password: 'password456' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message', 'User already exists');
  });

  it('rejects invalid email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'password123' });

    expect(res.status).toBe(400);
  });

  it('rejects short password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'test@example.com', password: 'short' });

    expect(res.status).toBe(400);
  });
});

describe('POST /api/v1/auth/login', () => {
  beforeEach(async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'login@example.com', password: 'password123' });
  });

  it('logs in with valid credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'login@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data.user).toHaveProperty('email', 'login@example.com');
  });

  it('rejects wrong password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'login@example.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('message', 'Invalid email or password');
  });

  it('rejects non-existent user', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nonexistent@example.com', password: 'password123' });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty('message', 'Invalid email or password');
  });
});

describe('GET /api/v1/users/me', () => {
  it('returns user info with valid token', async () => {
    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'me@example.com', password: 'password123' });

    const token = registerRes.body.data.accessToken;

    const res = await request(app).get('/api/v1/users/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('email', 'me@example.com');
    expect(res.body.data).toHaveProperty('_id');
  });

  it('rejects request without token', async () => {
    const res = await request(app).get('/api/v1/users/me');

    expect(res.status).toBe(401);
  });

  it('rejects request with invalid token', async () => {
    const res = await request(app).get('/api/v1/users/me').set('Authorization', 'Bearer invalid-token');

    expect(res.status).toBe(401);
  });
});

describe('social accounts', () => {
  const path = '/api/v1/auth/social';
  const details = { fullName: 'Ada Lane', stage: 'Student', accessRole: 'admin' };
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  it.each(['google', 'github', 'linkedin'])(
    'binds %s to a verified, single-use profile',
    async (provider) => {
      vi.stubEnv('OAUTH_API_URL', 'https://test.example/api/v1');
      vi.stubEnv('FRONTEND_URL', 'https://test.example');
      vi.stubEnv('OAUTH_' + provider.toUpperCase() + '_ID', 'example');
      vi.stubEnv('OAUTH_' + provider.toUpperCase() + '_SECRET', 'example');
      let verified = true;
      let email = 'Ada@example.com';
      vi.stubGlobal('fetch', async (url) =>
        Response.json(
          url.endsWith('/emails')
            ? [{ primary: true, email, verified }]
            : { access_token: 'test', email, email_verified: verified, id: 123, sub: '123' },
        ),
      );
      const browser = request.agent(app);
      async function authorize(mode) {
        const start = await browser.get(path + '/' + provider + '/start?mode=' + mode).expect(302);
        const state = new URL(start.headers.location).searchParams.get('state');
        const callback = path + '/' + provider + '/callback?code=test&state=' + state;
        await request(app).get(callback).expect(400);
        const result = await browser.get(callback).expect(302);
        await browser.get(callback).expect(400);
        return result.headers.location;
      }
      await browser
        .post('/api/v1/auth/register')
        .send({ email: 'other@example.org', password: 'password' })
        .expect(201);
      email = 'OTHER@example.org';
      expect(await authorize('register')).toContain('duplicate');
      expect(await authorize('login')).toContain('duplicate');
      await browser
        .post(path + '/finish')
        .send(details)
        .expect(410);
      email = 'Ada@example.com';
      verified = false;
      expect(await authorize('register')).toContain('failed');
      verified = true;
      expect(await authorize('register')).toContain('register?social=pending');
      const first = await browser
        .post(path + '/finish')
        .send(details)
        .expect(200);
      expect(first.body.data.user).toMatchObject({
        email: email.toLowerCase(),
        accessRole: 'candidate',
        stage: 'Student',
      });
      await browser
        .post(path + '/finish')
        .send(details)
        .expect(410);
      expect(await authorize('register')).toContain('duplicate');
      expect(await authorize('login')).toContain('login?social=pending');
      const login = await browser
        .post(path + '/finish')
        .send({})
        .expect(200);
      expect(login.body.data.user.id).toBe(first.body.data.user.id);
      await browser.post('/api/v1/auth/register').send({ email, password: 'password' }).expect(400);
    },
  );
});
