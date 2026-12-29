const request = require('supertest');
const { setup, teardown, clearDB } = require('./setup');
const createApp = require('./app');
const Skill = require('../src/modules/skills/skill.model');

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
    .send({ email: 'skills@example.com', password: 'password123' });
  authToken = res.body.data.accessToken;

  await Skill.create([
    { name: 'React', category: 'frontend' },
    { name: 'Node.js', category: 'backend' },
  ]);
});

describe('GET /api/v1/readiness/skills', () => {
  it('returns all skills when authenticated', async () => {
    const res = await request(app)
      .get('/api/v1/readiness/skills')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toHaveProperty('name');
  });

  it('rejects unauthenticated request', async () => {
    const res = await request(app).get('/api/v1/readiness/skills');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/v1/readiness/skills/declare', () => {
  it('declares a skill successfully', async () => {
    const skills = await Skill.find();
    const skillId = skills[0]._id.toString();

    const res = await request(app)
      .post('/api/v1/readiness/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId, claimedLevel: 'intermediate' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('claimedLevel', 'intermediate');
  });

  it('rejects invalid skillId', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId: 'invalid', claimedLevel: 'beginner' });

    expect(res.status).toBe(400);
  });

  it('rejects missing fields', async () => {
    const res = await request(app)
      .post('/api/v1/readiness/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it('updates level on re-declaration', async () => {
    const skills = await Skill.find();
    const skillId = skills[0]._id.toString();

    await request(app)
      .post('/api/v1/readiness/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId, claimedLevel: 'beginner' });

    const res = await request(app)
      .post('/api/v1/readiness/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId, claimedLevel: 'advanced' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('claimedLevel', 'advanced');
  });
});

describe('GET /api/v1/readiness/skills/user', () => {
  it('returns empty array for new user', async () => {
    const res = await request(app)
      .get('/api/v1/readiness/skills/user')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  it('returns declared skills', async () => {
    const skills = await Skill.find();
    await request(app)
      .post('/api/v1/readiness/skills/declare')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ skillId: skills[0]._id.toString(), claimedLevel: 'beginner' });

    const res = await request(app)
      .get('/api/v1/readiness/skills/user')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

it('only verifies complete, assigned, single-use tests and grants no level for zero correct', async () => {
  const Question = require('../src/modules/readiness/models/Question');
  const skillId = (await Skill.findOne()).id;
  const auth = 'Bearer ' + authToken;
  await request(app).post('/api/v1/readiness/skills/declare').set('Authorization', auth)
    .send({ skillId, claimedLevel: 'advanced' }).expect(200);
  const questions = await Question.create([1,2,3].map(i => ({
    skillId, level: 'advanced', topic: 'scope', text: 'question ' + i, options: ['a','b','c','d'], correctAnswer: 0
  })));
  const answers = questions.map(q => ({ questionId: q.id, selectedAnswer: 1 }));
  const submit = entries => request(app).post('/api/v1/readiness/tests/submit').set('Authorization', auth)
    .send({ skillId, answers: entries });
  const begin = () => request(app).get('/api/v1/readiness/tests/' + skillId).set('Authorization', auth).expect(200);
  await submit(answers).expect(409);
  const assignment = await begin();
  expect(assignment.body.questions[0].correctAnswer).toBeUndefined();
  await submit(answers.slice(1)).expect(409);
  await submit([answers[0], answers[0], answers[1]]).expect(400);
  expect((await submit(answers).expect(200)).body.verifiedLevel).toBe('unverified');
  await submit(answers).expect(409);
  await begin();
  expect((await submit(answers.map(a => ({ ...a, selectedAnswer: 0 }))).expect(200)).body.verifiedLevel).toBe('advanced');
});
