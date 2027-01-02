const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const express = require('express');
const database = require('./database');

test('OAuth callback and profile completion', { skip: !database.enabled }, async t => {
  const close = await database.setup();
  t.after(close);
  process.env.FRONTEND_URL = 'http://localhost:3000';
  process.env.OAUTH_API_URL = 'http://localhost:3000/api/v1';
  const app = express();
  app.use(require('cookie-parser')(), express.json(), require('../src/modules/auth/social'));
  app.use((err, req, res, next) => res.sendStatus(err.statusCode || 500));
  for (const provider of ['google', 'github', 'linkedin']) {
    await t.test(provider, async sub => {
      const prefix = 'OAUTH_' + provider.toUpperCase();
      process.env[prefix + '_ID'] = 'fixture';
      process.env[prefix + '_SECRET'] = 'fixture';
      const email = provider + '@example.test';
      let verified = false;
      sub.mock.method(global, 'fetch', async url => {
        if (url.toLowerCase().endsWith('token')) return Response.json({ access_token: 'fixture' });
        if (url.endsWith('/emails')) return Response.json([{ primary: true, verified, email }]);
        return Response.json({ sub: '123', id: 123, email_verified: verified, email });
      });
      const agent = request.agent(app);
      async function callback(mode, expected) {
        const start = await agent.get('/' + provider + '/start?mode=' + mode).expect(302);
        const params = new URL(start.headers.location).searchParams;
        assert.equal(params.get('redirect_uri'), process.env.OAUTH_API_URL + '/auth/social/' + provider + '/callback');
        const path = '/' + provider + '/callback';
        const query = { state: params.get('state'), code: 'fixture' };
        await agent.get(path).query({ ...query, state: 'invalid' }).expect(400);
        await agent.get(path).query(query).expect(302).expect('Location', process.env.FRONTEND_URL + expected);
        await agent.get(path).query(query).expect(400);
      }
      const path = '/' + provider + '/callback';
      const start = await agent.get('/' + provider + '/start?mode=register&intent=hiring').expect(302);
      const state = new URL(start.headers.location).searchParams.get('state');
      await request(app).get(path).set('Accept', 'text/html').query({ state }).expect(302)
        .expect('Location', process.env.FRONTEND_URL + '/login?social=expired');
      await agent.get(path).query({ state, error: 'access_denied' }).expect(302)
        .expect('Location', process.env.FRONTEND_URL + '/register?social=cancelled&intent=hiring');
      await callback('register', '/register?social=failed');
      verified = true;
      await callback('register', '/register?social=pending');
      await agent.post('/finish').send({ fullName: ' ' }).expect(400);
      await agent.get('/pending').expect(200).expect({ mode: 'register', email });
      const profile = { fullName: 'Test Account', stage: 'Recruiter', accessRole: 'admin' };
      const created = await agent.post('/finish').send(profile).expect(200);
      assert.equal(created.body.data.user.accessRole, 'candidate');
      await agent.post('/finish').send(profile).expect(410);
      await callback('register', '/login?social=duplicate');
      await callback('login', '/login?social=pending');
      const loggedIn = await agent.post('/finish').send({}).expect(200);
      assert.equal(loggedIn.body.data.user.email, email);
    });
  }
});
