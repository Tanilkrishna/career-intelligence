const request = require('supertest');
const { setup, teardown, clearDB } = require('./setup');
const createApp = require('../src/app');
const Skill = require('../src/models/Skill');

let app;
let authToken;

beforeAll(async () => {
  await setup();
  app = createApp();
});

afterAll(async () => {
  await teardown();
});

beforeEach(async () => {
  await clearDB();

  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: 'skills@example.com', password: 'password123' });
  authToken = res.body.token;

  await Skill.create([
    { name: 'React', category: 'frontend' },
    { name: 'Node.js', category: 'backend' },
  ]);
});

describe('GET /api/skills', () => {
  it('returns all skills when authenticated', async () => {
    const res = await request(app)
      .get('/api/skills')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toHaveProperty('name');
  });

  it('rejects unauthenticated request', async () => {
    const res = await request(app).get('/api/skills');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/skills/declare', () => {
  it('declares a skill successfully', async () => {
    const skills = await Skill.find();
    const skillId = skills[0]._id.toString();

    const res = await request(app)
      .post('/api/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId, claimedLevel: 'intermediate' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('claimedLevel', 'intermediate');
  });

  it('rejects invalid skillId', async () => {
    const res = await request(app)
      .post('/api/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId: 'invalid', claimedLevel: 'beginner' });

    expect(res.status).toBe(400);
  });

  it('rejects missing fields', async () => {
    const res = await request(app)
      .post('/api/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it('updates level on re-declaration', async () => {
    const skills = await Skill.find();
    const skillId = skills[0]._id.toString();

    await request(app)
      .post('/api/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId, claimedLevel: 'beginner' });

    const res = await request(app)
      .post('/api/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId, claimedLevel: 'advanced' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('claimedLevel', 'advanced');
  });
});

describe('GET /api/skills/user', () => {
  it('returns empty array for new user', async () => {
    const res = await request(app)
      .get('/api/skills/user')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  it('returns declared skills', async () => {
    const skills = await Skill.find();
    await request(app)
      .post('/api/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId: skills[0]._id.toString(), claimedLevel: 'beginner' });

    const res = await request(app)
      .get('/api/skills/user')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});
