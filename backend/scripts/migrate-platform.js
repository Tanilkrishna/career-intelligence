// Both input databases are read-only. Publish only after a successful rehearsal.
const { mongo: { MongoClient } } = require('mongoose');
const { targets } = require('../src/modules/readiness/sync');
const key = value => value.trim().toLowerCase();
const read = (db, collection, projection) => db.collection(collection).find({}, { projection }).toArray();

async function migrate(primary, platform, stage) {
  const names = (await primary.listCollections().toArray()).filter(c => !c.name.startsWith('system.'));
  if (!names.some(c => c.name === 'users') || !(await platform.listCollections({ name: 'users' }).hasNext()))
    throw Error('Check source database names');
  if (stage && (!/^unified_stage_\w+$/.test(stage.databaseName) ||
      [primary, platform].some(db => db.databaseName === stage.databaseName) ||
      await stage.listCollections().hasNext())) throw Error('Use a new empty unified_stage_* database');

  const output = {};
  function add(name, doc) {
    (output[name] ||= []).push(doc);
  }
  const ids = new Set(), emails = new Set();
  const accounts = await read(platform, 'users');
  for (const user of [...await read(primary, 'users', { email: 1 }), ...accounts]) {
    if (ids.has(String(user._id)) || emails.has(key(user.email))) throw Error('Account collision. Review identities before migration.');
    ids.add(String(user._id));
    emails.add(key(user.email));
  }
  const users = new Map(accounts.map(user => [String(user._id), user]));
  function owner(doc) {
    const user = users.get(String(doc.userId));
    if (!user) throw Error('Unknown platform account');
    return user;
  }
  for (const user of accounts) {
    user.email = key(user.email);
    add('users', user);
  }
  async function catalog(name, field, transform) {
    const existing = new Map((await read(primary, name)).map(row => [key(row[field]), row._id]));
    const mapping = new Map();
    for (const row of await read(platform, name)) {
      const value = key(row[field]);
      transform(row);
      if (!existing.has(value)) {
        existing.set(value, row._id);
        add(name, row);
      }
      mapping.set(String(row._id), existing.get(value));
    }
    return id => {
      if (!mapping.has(String(id))) throw Error('Missing reference in ' + name);
      return mapping.get(String(id));
    };
  }
  const skill = await catalog('skills', 'name', row => {
    row.normalizedAliases = [key(row.name).replace(/[^a-z0-9]/g, '')];
  });
  const role = await catalog('jobroles', 'roleName', row => {
    for (const req of row.requiredSkills) req.skillId = skill(req.skillId);
  });
  const questionKey = q => JSON.stringify([q.skillId, q.level, q.text]);
  const questions = new Set((await read(primary, 'questions')).map(questionKey));
  for (const row of await read(platform, 'questions')) {
    row.skillId = skill(row.skillId);
    if (!questions.has(questionKey(row))) add('questions', row);
    questions.add(questionKey(row));
  }
  for (const row of await read(platform, 'careerprofiles')) {
    const user = owner(row);
    if (row.targetRoleId) row.targetRoleId = role(row.targetRoleId);
    user.targetRole = targets[row.targetRoleName] || null;
    add('careerprofiles', row);
  }
  for (const row of await read(platform, 'userskills')) {
    owner(row);
    row.skillId = skill(row.skillId);
    delete row.pendingQuestions;
    delete row.pendingLevel;
    add('userskills', row);
  }
  const histories = new Map();
  const reviews = platform.collection('resumeevaluations').find({}, {
    projection: { userId: 1, createdAt: 1, finalScore: 1, resumeHash: 1 }
  }).sort({ createdAt: 1, _id: 1 });
  for await (const row of reviews) {
    const user = owner(row);
    const history = histories.get(user) || [];
    history.push({ score: row.finalScore, at: row.createdAt, role: 'Platform review', hash: row.resumeHash });
    if (history.length > 30) history.shift();
    histories.set(user, history);
  }
  for (const [user, resumeHistory] of histories) add('assessmentresults', { userId: user._id, resumeHistory });
  const counts = Object.fromEntries(Object.entries(output).map(([name, rows]) => [name, rows.length]));
  if (!stage) return counts;

  for (const { name, type, options } of names) {
    if (type !== 'collection' || options.capped || options.timeseries) throw Error('Unsupported collection ' + name);
    const dest = await stage.createCollection(name, options);
    const source = primary.collection(name);
    for (const { v, ns, ...index } of await source.indexes()) {
      if (index.name !== '_id_') await dest.createIndexes([index]);
    }
    let batch = [];
    for await (const row of source.find()) {
      batch.push(row);
      if (batch.length === 500) {
        await dest.insertMany(batch);
        batch = [];
      }
    }
    if (batch.length) await dest.insertMany(batch);
    if (await dest.countDocuments() !== await source.countDocuments()) throw Error('Source count changed');
  }
  for (const [name, rows] of Object.entries(output)) await stage.collection(name).insertMany(rows);
  return counts;
}

async function main() {
  const mode = process.argv[2] || '--dry-run';
  if (!['--apply', '--dry-run', '--check-rollback'].includes(mode)) throw Error('Invalid mode');
  const variables = ['PRIMARY_MONGO_URI', 'PLATFORM_MONGO_URI'];
  if (mode === '--apply') variables.push('STAGING_MONGO_URI');
  const clients = variables.map(name => new MongoClient(process.env[name]));
  try {
    const dbs = clients.map(client => client.db());
    if (mode === '--check-rollback') {
      for (const db of dbs) {
        if (!await db.listCollections({ name: 'users' }).hasNext()) throw Error('Missing original users collection');
      }
      console.log('Both original account collections are reachable.');
    } else console.log(mode, await migrate(...dbs));
  } finally {
    await Promise.all(clients.map(client => client.close()));
  }
}
if (require.main === module) main().catch(error => {
  console.error(error.name === 'Error' ? error.message : error.name);
  process.exitCode = 1;
});
module.exports = migrate;
