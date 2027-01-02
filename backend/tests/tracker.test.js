const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const express = require('express');
const db = require('./database');
const auth = require('../src/modules/auth/auth.service');
const User = require('../src/modules/users/user.model');

test('tracker is private, persistent, validated and candidate-only', { skip: !db.enabled }, async t => {
  t.after(await db.setup());
  const app = express().use(express.json(), require('../src/core/middleware/auth.middleware'),
    require('../src/modules/users/tracker'));
  const alice = await auth.register('alice@example.org', 'password123');
  const bob = await auth.register('bob@example.org', 'password123');
  const call = (user, method, path = '/') => request(app)[method](path).set('Authorization', 'Bearer ' + user.accessToken);
  const job = { title: 'Engineer', company: 'Test', url: 'https://example.org/engineer' };
  await request(app).get('/').expect(401);
  await call(alice,'post').send({...job,url:'javascript:test'}).expect(400);
  const { body } = await call(alice,'post').send(job).expect(201);
  const path = '/' + body[0].id;
  assert.equal((await call(alice,'post').send(job).expect(200)).body.length,1);
  assert.equal((await User.findById(alice.user.id)).opportunities,undefined);
  await call(bob,'get').expect(200, []);
  await call(bob,'delete',path).expect(404);
  await call(alice,'patch',path).send({stage:'Interview',followUp:'2030-02-30'}).expect(400);
  await call(alice,'patch',path).send({stage:'Interview',followUp:'2030-02-01'}).expect(200);
  assert.equal((await call(alice,'get')).body[0].stage,'Interview');
  await call(alice,'delete',path).expect(200, []);
  await User.updateOne({_id:bob.user.id},{$set:{accessRole:'recruiter'}});
  await call(bob,'get').expect(403);
});
