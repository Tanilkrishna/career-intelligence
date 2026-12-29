const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { setup, teardown, clearDB } = require('./setup');
const createApp = require('./app');
const Skill = require('../src/modules/skills/skill.model');
const JobRole = require('../src/modules/readiness/models/JobRole');
const CareerProfile = require('../src/modules/readiness/models/CareerProfile');
const User = require('../src/modules/users/user.model');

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
    .send({ email: 'career@example.com', password: 'password123' });
  authToken = res.body.data.accessToken;
});

/** Helper: seed skills and a job role, return { react, js, jobRole } */
async function seedJobRole() {
  const react = await Skill.create({ name: 'React', category: 'frontend' });
  const js = await Skill.create({ name: 'JavaScript', category: 'frontend' });
  const jobRole = await JobRole.create({
    roleName: 'Frontend Developer',
    requiredSkills: [
      { skillId: react._id, minimumLevel: 'intermediate', importance: 'core' },
      { skillId: js._id, minimumLevel: 'beginner', importance: 'secondary' },
    ],
  });
  return { react, js, jobRole };
}

/** Helper: create profile with a target role so roadmap is generated */
async function createProfileWithRole(roleId) {
  const res = await request(app)
    .post('/api/v1/readiness/career/profile')
    .set('Authorization', `Bearer ${authToken}`)
    .send({ targetRoleId: roleId.toString() });
  return res;
}

// ─── POST /api/v1/readiness/career/profile ────────────────────────────────────────────────

describe('POST /api/v1/readiness/career/profile', () => {
  it('creates a profile with valid data', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ yearsExperience: 3, projectCount: 5, resumeQualityScore: 7 });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('yearsExperience', 3);
    expect(res.body).toHaveProperty('projectCount', 5);
    expect(res.body).toHaveProperty('resumeQualityScore', 7);
  });

  it('rejects invalid targetRoleId', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ targetRoleId: 'not-a-valid-id' });

    expect(res.status).toBe(400);
  });

  it('returns 404 for non-existent targetRoleId', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ targetRoleId: '507f1f77bcf86cd799439011' });

    expect(res.status).toBe(404);
  });

  it('auto-calculates readiness when targetRoleId is set', async () => {
    const { jobRole } = await seedJobRole();

    const res = await createProfileWithRole(jobRole._id);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('targetRoleName', 'Frontend Developer');
    expect(res.body).toHaveProperty('readinessScore');
    expect(typeof res.body.readinessScore).toBe('number');
    expect(res.body).toHaveProperty('readinessBreakdown');
    expect(res.body).toHaveProperty('interpretation');
    expect(res.body.roadmap.length).toBeGreaterThan(0);
  });

  it('upserts on second call (updates existing profile)', async () => {
    await request(app)
      .post('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ yearsExperience: 1 });

    const res = await request(app)
      .post('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ yearsExperience: 5 });

    expect(res.status).toBe(200);
    expect(res.body.yearsExperience).toBe(5);

    const profiles = await CareerProfile.find({});
    expect(profiles).toHaveLength(1);
  });
});

// ─── GET /api/v1/readiness/career/profile ─────────────────────────────────────────────────

describe('GET /api/v1/readiness/career/profile', () => {
  it('returns default object when no profile exists', async () => {
    const res = await request(app)
      .get('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.targetRoleName).toBe('');
    expect(res.body.readinessScore).toBe(0);
    expect(res.body.roadmap).toEqual([]);
    expect(res.body.progressHistory).toEqual([]);
    expect(res.body.interpretation).toBe('Not Assessed');
    expect(res.body.yearsExperience).toBe(0);
    expect(res.body.projectCount).toBe(0);
    expect(res.body.resumeQualityScore).toBe(5);
  });

  it('returns existing profile', async () => {
    await request(app)
      .post('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ yearsExperience: 4, projectCount: 10 });

    const res = await request(app)
      .get('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.yearsExperience).toBe(4);
    expect(res.body.projectCount).toBe(10);
  });
});

// ─── GET /api/v1/readiness/career/roadmap ─────────────────────────────────────────────────

describe('GET /api/v1/readiness/career/roadmap', () => {
  it('returns 400 if no target role set', async () => {
    const res = await request(app)
      .get('/api/v1/readiness/career/roadmap')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/target role/i);
  });

  it('returns 400 if profile exists but no target role', async () => {
    await request(app)
      .post('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ yearsExperience: 2 });

    const res = await request(app)
      .get('/api/v1/readiness/career/roadmap')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(400);
  });

  it('returns roadmap with correct structure when target role is set', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .get('/api/v1/readiness/career/roadmap')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('roadmap');
    expect(res.body.roadmap).toHaveProperty('phases');
    expect(Array.isArray(res.body.roadmap.phases)).toBe(true);
    expect(res.body.roadmap.phases.length).toBe(4);
    expect(res.body).toHaveProperty('estimatedTotalWeeks');
    expect(res.body).toHaveProperty('currentPhase');
    expect(res.body).toHaveProperty('completionPercentage');
    expect(res.body).toHaveProperty('targetRole', 'Frontend Developer');
    expect(res.body).toHaveProperty('skillGaps');
    expect(res.body).toHaveProperty('aiInsights');

    const phase = res.body.roadmap.phases[0];
    expect(phase).toHaveProperty('name');
    expect(phase).toHaveProperty('order');
    expect(phase).toHaveProperty('duration');
    expect(phase).toHaveProperty('milestones');
    expect(Array.isArray(phase.milestones)).toBe(true);
    expect(phase.milestones.length).toBeGreaterThan(0);
  });
});

// ─── GET /api/v1/readiness/career/readiness ───────────────────────────────────────────────

describe('GET /api/v1/readiness/career/readiness', () => {
  it('returns 400 if no target role set', async () => {
    const res = await request(app)
      .get('/api/v1/readiness/career/readiness')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/target role/i);
  });

  it('returns readiness data when target role is set', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .get('/api/v1/readiness/career/readiness')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('readiness');
    expect(res.body.readiness).toHaveProperty('overall');
    expect(res.body.readiness).toHaveProperty('breakdown');
    expect(res.body.readiness).toHaveProperty('interpretation');
    expect(res.body).toHaveProperty('targetRole', 'Frontend Developer');
    expect(res.body).toHaveProperty('skillGaps');
    expect(res.body).toHaveProperty('aiInsights');
  });
});

// ─── POST /api/v1/readiness/career/progress ───────────────────────────────────────────────

describe('POST /api/v1/readiness/career/progress', () => {
  it('toggles a milestone successfully', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 0, milestoneIndex: 0, completed: true });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('completionPercentage');
    expect(typeof res.body.completionPercentage).toBe('number');
    expect(res.body).toHaveProperty('currentPhase');
    expect(res.body).toHaveProperty('roadmap');
    expect(res.body.roadmap).toHaveProperty('phases');
  });

  it('toggles a milestone with notes', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 0, milestoneIndex: 0, completed: true, notes: 'Done studying React basics' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns 400 for phaseIndex out of bounds', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 99, milestoneIndex: 0, completed: true });

    expect(res.status).toBe(400);
  });

  it('returns 400 for milestoneIndex out of bounds', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 0, milestoneIndex: 99, completed: true });

    expect(res.status).toBe(400);
  });

  it('returns 400 for missing required fields', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 0 });

    expect(res.status).toBe(400);
  });

  it('rejects negative phaseIndex', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: -1, milestoneIndex: 0, completed: true });

    expect(res.status).toBe(400);
  });

  it('rejects negative milestoneIndex', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 0, milestoneIndex: -1, completed: true });

    expect(res.status).toBe(400);
  });

  it('rejects non-integer phaseIndex', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 1.5, milestoneIndex: 0, completed: true });

    expect(res.status).toBe(400);
  });

  it('rejects non-integer milestoneIndex', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 0, milestoneIndex: 0.7, completed: true });

    expect(res.status).toBe(400);
  });

  it('returns 404 when no profile exists', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 0, milestoneIndex: 0, completed: true });

    expect(res.status).toBe(404);
  });

  it('returns 400 when profile has no roadmap', async () => {
    await request(app)
      .post('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ yearsExperience: 2 });

    const res = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ phaseIndex: 0, milestoneIndex: 0, completed: true });

    expect(res.status).toBe(400);
  });
});

// ─── GET /api/v1/readiness/career/progress ────────────────────────────────────────────────

describe('GET /api/v1/readiness/career/progress', () => {
  it('returns empty progress when no profile exists', async () => {
    const res = await request(app)
      .get('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.progressHistory).toEqual([]);
    expect(res.body.completionPercentage).toBe(0);
    expect(res.body.currentPhase).toBe(0);
    expect(res.body.roadmap).toEqual({ phases: [] });
  });

  it('returns roadmap phases with _id on milestones (from Mongoose)', async () => {
    const { jobRole } = await seedJobRole();
    await createProfileWithRole(jobRole._id);

    const res = await request(app)
      .get('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.roadmap.phases.length).toBeGreaterThan(0);
    const milestone = res.body.roadmap.phases[0].milestones[0];
    expect(milestone).toHaveProperty('_id');
  });
});

// ─── POST /api/v1/readiness/skill-analysis ────────────────────────────────────────────────

describe('POST /api/v1/readiness/skill-analysis', () => {
  it('accepts valid skill analysis submission', async () => {
    await Skill.create({ name: 'React', category: 'frontend' });

    const res = await request(app)
      .post('/api/v1/readiness/skill-analysis')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skills: { React: 7 } });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('message', 'Skill analysis processed successfully');
    expect(res.body).toHaveProperty('processedSkills');
  });

  it('rejects empty skills object', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/skill-analysis')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skills: {} });

    expect(res.status).toBe(400);
  });

  it('rejects non-numeric resumeQuality', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/skill-analysis')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skills: { React: 5 }, resumeQuality: 'abc' });

    expect(res.status).toBe(400);
  });

  it('rejects resumeQuality below 1', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/skill-analysis')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skills: { React: 5 }, resumeQuality: 0 });

    expect(res.status).toBe(400);
  });

  it('rejects resumeQuality above 10', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/skill-analysis')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skills: { React: 5 }, resumeQuality: 11 });

    expect(res.status).toBe(400);
  });
});

// ─── Auth: all endpoints reject unauthenticated requests ─────────────────────

describe('Auth: unauthenticated requests return 401', () => {
  it('POST /api/v1/readiness/career/profile', async () => {
    const res = await request(app).post('/api/v1/readiness/career/profile').send({});
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/readiness/career/profile', async () => {
    const res = await request(app).get('/api/v1/readiness/career/profile');
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/readiness/career/roadmap', async () => {
    const res = await request(app).get('/api/v1/readiness/career/roadmap');
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/readiness/career/readiness', async () => {
    const res = await request(app).get('/api/v1/readiness/career/readiness');
    expect(res.status).toBe(401);
  });

  it('POST /api/v1/readiness/career/progress', async () => {
    const res = await request(app).post('/api/v1/readiness/career/progress').send({});
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/readiness/career/progress', async () => {
    const res = await request(app).get('/api/v1/readiness/career/progress');
    expect(res.status).toBe(401);
  });

  it('POST /api/v1/readiness/skill-analysis', async () => {
    const res = await request(app).post('/api/v1/readiness/skill-analysis').send({});
    expect(res.status).toBe(401);
  });
});

// ─── Full user flow ──────────────────────────────────────────────────────────

describe('Full user flow: profile → roadmap → progress → verify', () => {
  let flowToken;

  beforeEach(async () => {
    // Create user directly to avoid auth rate limiter exhaustion
    const hash = await bcrypt.hash('password123', 10);
    const user = await User.create({ email: 'flow@example.com', passwordHash: hash });
    flowToken = require('../src/shared/utils/jwt').signAccessToken({ id: user.id });
  });

  it('completes end-to-end career workflow', async () => {
    const { jobRole } = await seedJobRole();

    // 1. Create profile with target role
    const profileRes = await request(app)
      .post('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${flowToken}`)
      .send({ targetRoleId: jobRole._id.toString() });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.targetRoleName).toBe('Frontend Developer');
    expect(profileRes.body.roadmap.length).toBe(4);
    expect(profileRes.body.completionPercentage).toBe(0);

    // 2. Get roadmap
    const roadmapRes = await request(app)
      .get('/api/v1/readiness/career/roadmap')
      .set('Authorization', `Bearer ${flowToken}`);
    expect(roadmapRes.status).toBe(200);
    expect(roadmapRes.body.roadmap.phases.length).toBe(4);
    expect(roadmapRes.body.roadmap.phases[0].status).toBe('active');
    expect(roadmapRes.body.roadmap.phases[1].status).toBe('locked');

    // 3. Toggle first milestone as completed
    const toggleRes = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${flowToken}`)
      .send({ phaseIndex: 0, milestoneIndex: 0, completed: true });
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.success).toBe(true);
    expect(toggleRes.body.completionPercentage).toBeGreaterThan(0);

    // 4. Verify progress persists via GET progress
    const progressRes = await request(app)
      .get('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${flowToken}`);
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.progressHistory.length).toBe(1);
    expect(progressRes.body.completionPercentage).toBeGreaterThan(0);
    expect(progressRes.body.roadmap.phases[0].milestones[0].completed).toBe(true);

    // 5. Verify profile also reflects progress
    const profileGetRes = await request(app)
      .get('/api/v1/readiness/career/profile')
      .set('Authorization', `Bearer ${flowToken}`);
    expect(profileGetRes.status).toBe(200);
    expect(profileGetRes.body.completionPercentage).toBeGreaterThan(0);

    // 6. Complete all milestones in phase 0, verify phase advancement
    const phase0Milestones = roadmapRes.body.roadmap.phases[0].milestones.length;
    for (let i = 1; i < phase0Milestones; i++) {
      await request(app)
        .post('/api/v1/readiness/career/progress')
        .set('Authorization', `Bearer ${flowToken}`)
        .send({ phaseIndex: 0, milestoneIndex: i, completed: true });
    }

    const afterPhaseRes = await request(app)
      .get('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${flowToken}`);
    expect(afterPhaseRes.body.roadmap.phases[0].status).toBe('completed');
    expect(afterPhaseRes.body.roadmap.phases[1].status).toBe('active');
    expect(afterPhaseRes.body.currentPhase).toBe(1);

    // 7. Uncomplete a milestone (toggle back)
    const uncompleteRes = await request(app)
      .post('/api/v1/readiness/career/progress')
      .set('Authorization', `Bearer ${flowToken}`)
      .send({ phaseIndex: 0, milestoneIndex: 0, completed: false });
    expect(uncompleteRes.status).toBe(200);
    expect(uncompleteRes.body.roadmap.phases[0].status).toBe('active');
  });
});

it('keeps the review for the same role and resets its contribution on a switch', async () => {
  const { jobRole, react } = await seedJobRole();
  await createProfileWithRole(jobRole._id);
  await CareerProfile.updateOne({}, { resumeQualityComposite: 91, finalResumeScore: 91 });
  const same = await createProfileWithRole(jobRole._id);
  expect(same.body.resumeQualityComposite).toBe(91);
  const other = await JobRole.create({ roleName: 'Full Stack Developer',
    requiredSkills: [{ skillId: react._id, minimumLevel: 'advanced' }] });
  const changed = await createProfileWithRole(other._id);
  expect(changed.status).toBe(200);
  expect(changed.body.resumeQualityComposite).toBe(0);
  expect(changed.body.readinessBreakdown.resumeQuality).not.toBe(91);
  expect(changed.body.readinessSnapshots).toHaveLength(1);
});
