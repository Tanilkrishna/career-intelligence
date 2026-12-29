const request = require('supertest');
const { setup, teardown, clearDB } = require('./setup');
const createApp = require('./app');
const Skill = require('../src/modules/skills/skill.model');
const JobRole = require('../src/modules/readiness/models/JobRole');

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
    .post('/api/v1/auth/register')
    .send({ email: 'gap@example.com', password: 'password123' });
  authToken = res.body.data.accessToken;

  const react = await Skill.create({ name: 'React', category: 'frontend' });
  const js = await Skill.create({ name: 'JavaScript', category: 'frontend' });

  await JobRole.create({
    roleName: 'Frontend Developer',
    requiredSkills: [
      { skillId: react._id, minimumLevel: 'intermediate', importance: 'core' },
      { skillId: js._id, minimumLevel: 'beginner', importance: 'secondary' },
    ],
  });
});

describe('GET /api/v1/readiness/gap-analysis/roles', () => {
  it('returns all job roles', async () => {
    const res = await request(app)
      .get('/api/v1/readiness/gap-analysis/roles')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toHaveProperty('roleName', 'Frontend Developer');
    expect(res.body[0].requiredSkills).toHaveLength(2);
  });

  it('rejects unauthenticated request', async () => {
    const res = await request(app).get('/api/v1/readiness/gap-analysis/roles');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/v1/readiness/gap-analysis/:jobRoleId', () => {
  it('returns gap analysis for a valid role', async () => {
    const rolesRes = await request(app)
      .get('/api/v1/readiness/gap-analysis/roles')
      .set('Authorization', `Bearer ${authToken}`);
    const roleId = rolesRes.body[0]._id;

    const res = await request(app)
      .get(`/api/v1/readiness/gap-analysis/${roleId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('roleName', 'Frontend Developer');
    expect(res.body).toHaveProperty('readinessScore');
    expect(res.body).toHaveProperty('gaps');
    expect(res.body).toHaveProperty('recommendations');
    expect(res.body.gaps).toHaveLength(2);
  });

  it('returns zero readiness when user has no skills', async () => {
    const rolesRes = await request(app)
      .get('/api/v1/readiness/gap-analysis/roles')
      .set('Authorization', `Bearer ${authToken}`);
    const roleId = rolesRes.body[0]._id;

    const res = await request(app)
      .get(`/api/v1/readiness/gap-analysis/${roleId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.readinessScore).toBe(0);
    expect(res.body.metCount).toBe(0);
  });

  it('rejects invalid jobRoleId', async () => {
    const res = await request(app)
      .get('/api/v1/readiness/gap-analysis/invalid-id')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(400);
  });

  it('returns 404 for non-existent role', async () => {
    const res = await request(app)
      .get('/api/v1/readiness/gap-analysis/507f1f77bcf86cd799439011')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(404);
  });
});
