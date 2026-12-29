const test = require('node:test');
const assert = require('node:assert/strict');
const { mongo: { MongoClient, ObjectId } } = require('mongoose');
const migrate = require('../scripts/migrate-platform');

test('stage both databases with remapped skills and private history', { skip: !process.env.ASSESSMENT_TEST_URI }, async t => {
  const client = new MongoClient(process.env.ASSESSMENT_TEST_URI);
  const suffix = new ObjectId();
  const dbs = ['core_', 'legacy_', 'unified_stage_'].map(prefix => client.db(prefix + suffix));
  t.after(async () => {
    await Promise.all(dbs.map(db => db.dropDatabase()));
    await client.close();
  });
  const [core, legacy, stage] = dbs;
  await core.collection('users').createIndex({ email: 1 }, { unique: true });
  await core.collection('users').insertOne({ email: 'one@example.org' });
  const { insertedId: userId } = await legacy.collection('users').insertOne({ email: 'One@example.org' });
  await assert.rejects(migrate(...dbs), /collision/);
  await legacy.collection('users').updateOne({}, { $set: { email: 'two@example.org' } });
  const { insertedId: id } = await core.collection('skills').insertOne({ name: 'React' });
  const { insertedId: skillId } = await legacy.collection('skills').insertOne({ name: 'react' });
  await legacy.collection('userskills').insertOne({ userId, skillId, pendingQuestions: ['old'] });
  await legacy.collection('resumeevaluations').insertOne({ userId, finalScore: 72, resumeText: 'private' });
  assert.equal((await migrate(core, legacy)).users, 1);
  assert.equal(await stage.listCollections().hasNext(), false);
  await migrate(...dbs);
  assert.equal(await stage.collection('users').countDocuments(), 2);
  const record = await stage.collection('userskills').findOne();
  assert.ok(record.skillId.equals(id));
  assert.equal(record.pendingQuestions, undefined);
  const result = await stage.collection('assessmentresults').findOne();
  assert.equal(result.resumeHistory[0].score, 72);
  assert.ok(!JSON.stringify(result).includes('private'));
  assert.equal(await core.collection('users').countDocuments(), 1);
  assert.deepEqual((await legacy.collection('userskills').findOne()).pendingQuestions, ['old']);
  await assert.rejects(migrate(...dbs), /empty/);
});
