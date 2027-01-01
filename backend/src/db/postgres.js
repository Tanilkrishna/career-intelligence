// Compatibility boundary for the existing Mongoose schemas, validation and populate.
// PostgreSQL owns the data, uniqueness, foreign keys and write serialization.
const { Pool } = require('pg');
const mongoose = require('mongoose');
const { find, updateOne } = require('mingo');
const tables = new Set(
  'users skills jobrequirements projects jobroles questions userprojects userskills careerprofiles careerscores assessmentresults analysisjobs chatsessions hiringjobs hiringreviews hiringaudits socialflows'.split(
    ' ',
  ),
);
const owners = new Set(
  'userprojects userskills careerprofiles careerscores assessmentresults analysisjobs chatsessions'.split(
    ' ',
  ),
);
const id = () => new mongoose.Types.ObjectId().toString();
function normalize(value) {
  if (value == null || typeof value !== 'object' || value instanceof RegExp) return value;
  if (typeof value.toJSON === 'function') return JSON.parse(JSON.stringify(value));
  if (Array.isArray(value)) return Array.from(value, normalize);
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v)]));
}
function poolFor(url) {
  const target = new URL(url);
  const local =
    ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname) && !target.searchParams.has('host');
  const socket = target.searchParams.get('host')?.startsWith('/');
  if (!local && !socket) {
    for (const key of ['sslmode', 'ssl', 'sslcert', 'sslkey', 'sslrootcert']) target.searchParams.delete(key);
  }
  const pool = new Pool({
    connectionString: target.toString(),
    max: 5,
    connectionTimeoutMillis: 10000,
    ssl:
      local || socket
        ? false
        : {
            rejectUnauthorized: true,
            ...(process.env.SUPABASE_CA_FILE
              ? { ca: require('fs').readFileSync(process.env.SUPABASE_CA_FILE) }
              : {}),
          },
  });
  pool.on('error', (err) => console.error('Postgres idle connection error', err.code));
  return pool;
}
async function write(pool, name, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialize conditional updates including absent-row upserts across API/worker processes.
    await client.query('SELECT pg_advisory_xact_lock(91382,hashtext($1))', [name]);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') throw Object.assign(new Error('Duplicate key'), { code: 11000 });
    throw error;
  } finally {
    client.release();
  }
}
function collection(pool, name) {
  if (!tables.has(name)) throw Error('Unknown career table ' + name);
  const table = 'career.' + name;
  async function rows(client, filter = {}, opts = {}) {
    const query = normalize(filter);
    const where = [],
      params = [];
    const fields = {
      _id: 'id',
      ...(owners.has(name) ? { userId: 'user_id' } : {}),
      ...(name === 'hiringreviews' ? { candidate: 'candidate_id', recruiter: 'recruiter_id' } : {}),
    };
    for (const [key, column] of Object.entries(fields)) {
      const value = query[key];
      if (typeof value === 'string') where.push(column + '=$' + params.push(value));
      else if (Array.isArray(value?.$in) && value.$in.every((v) => typeof v === 'string'))
        where.push(column + '=ANY($' + params.push(value.$in) + '::text[])');
    }
    if (name === 'users' && typeof query.email === 'string') {
      where.push('email=lower($' + params.push(query.email) + ')');
      if (opts.collation?.strength === 2) delete query.email;
    }
    for (const key of ['socialId', 'skillId', 'status', 'org', 'username', 'name', 'role', 'roleName']) {
      if (typeof query[key] === 'string' && !opts.collation)
        where.push("(doc->>'" + key + "')=$" + params.push(query[key]));
    }
    if (
      name === 'analysisjobs' &&
      query.$or?.every((c) => ['queued', 'running'].includes(c.status)) &&
      query.$or.length
    )
      where.push("doc->>'status' in ('running','queued')");
    const result = await client.query(
      'SELECT doc FROM ' + table + (where.length ? ' WHERE ' + where.join(' AND ') : ''),
      params,
    );
    const cursor = find(
      result.rows.map((r) => r.doc),
      query,
      opts.projection || {},
      { scriptEnabled: false },
    );
    if (opts.sort)
      cursor.sort(Object.fromEntries(Array.isArray(opts.sort) ? opts.sort : Object.entries(opts.sort)));
    if (opts.skip) cursor.skip(opts.skip);
    if (opts.limit) cursor.limit(Math.abs(opts.limit));
    return cursor.all();
  }
  async function insert(client, doc) {
    const row = normalize(doc);
    row._id ??= id();
    await client.query('INSERT INTO ' + table + '(id,doc) VALUES ($1,$2)', [row._id, row]);
    return row;
  }
  async function modify(client, filter, update, opts = {}, many = false) {
    const docs = await rows(client, filter, { ...opts, projection: null, limit: many ? 0 : 1 });
    const matchedCount = docs.length;
    const before = docs[0] && structuredClone(docs[0]);
    const { $setOnInsert, ...change } = normalize(update);
    let modifiedCount = 0,
      upsertedId = null;
    if (!matchedCount && opts.upsert) {
      const equal = Object.entries(normalize(filter)).filter(
        ([k, v]) => !k.startsWith('$') && typeof v !== 'object',
      );
      const doc = { ...Object.fromEntries(equal), ...$setOnInsert };
      if (Object.keys(change).length) updateOne([doc], {}, change);
      docs.push(await insert(client, doc));
      upsertedId = docs[0]._id;
    } else if (Object.keys(change).length) {
      for (const doc of docs) {
        const result = updateOne([doc], {}, change);
        if (!result.modifiedCount) continue;
        await client.query('UPDATE ' + table + ' SET doc=$2 WHERE id=$1', [doc._id, doc]);
        modifiedCount++;
      }
    }
    const value = opts.returnDocument === 'after' ? docs[0] : before;
    return {
      acknowledged: true,
      matchedCount,
      modifiedCount,
      upsertedId,
      upsertedCount: Number(!!upsertedId),
      value: value ? find([value], {}, opts.projection || {}).next() : null,
    };
  }
  async function remove(filter, opts, many, returnDoc) {
    return write(pool, name, async (c) => {
      const docs = await rows(c, filter, { ...opts, limit: many ? 0 : 1, projection: null });
      const { rowCount } = await c.query('DELETE FROM ' + table + ' WHERE id=ANY($1::text[])', [
        docs.map((d) => d._id),
      ]);
      return returnDoc
        ? find(docs, {}, opts?.projection || {}).next() || null
        : { acknowledged: true, deletedCount: rowCount };
    });
  }
  return {
    collectionName: name,
    find: (f, o) => ({ toArray: () => rows(pool, f, o) }),
    findOne: async (f, o) => (await rows(pool, f, { ...o, limit: 1 }))[0] || null,
    countDocuments: async (f, o) => (await rows(pool, f, o)).length,
    distinct: async (key, f) => [...new Set((await rows(pool, f)).map((d) => d[key]))],
    insertOne: (doc) =>
      write(pool, name, async (c) => ({ acknowledged: true, insertedId: (await insert(c, doc))._id })),
    insertMany: (docs) =>
      write(pool, name, async (c) => {
        const insertedIds = {};
        for (const [i, doc] of docs.entries()) insertedIds[i] = (await insert(c, doc))._id;
        return { acknowledged: true, insertedCount: docs.length, insertedIds };
      }),
    updateOne: (f, u, o) => write(pool, name, (c) => modify(c, f, u, o)),
    updateMany: (f, u, o) => write(pool, name, (c) => modify(c, f, u, o, true)),
    findOneAndUpdate: (f, u, o) => write(pool, name, async (c) => (await modify(c, f, u, o)).value),
    deleteOne: (f, o) => remove(f, o, false, false),
    deleteMany: (f, o) => remove(f, o, true, false),
    findOneAndDelete: (f, o) => remove(f, o, false, true),
    bulkWrite: (ops) =>
      write(pool, name, async (c) => {
        const counts = { matchedCount: 0, upsertedCount: 0, modifiedCount: 0 };
        for (const op of ops) {
          const { filter, update, upsert } = op.updateOne;
          const result = await modify(c, filter, update, { upsert });
          for (const key in counts) counts[key] += result[key];
        }
        return counts;
      }),
    // DDL is exclusively managed by the versioned Supabase migration.
    createIndex: async () => name,
  };
}
async function check(pool) {
  const { rowCount } = await pool.query('SELECT version FROM career.schema_version WHERE version=1');
  if (!rowCount) throw Error('Missing career schema');
}
async function connect(url) {
  const pool = poolFor(url);
  try {
    await check(pool);
  } catch (error) {
    await pool.end();
    throw error;
  }
  mongoose.set('autoCreate', false);
  mongoose.set('autoIndex', false);
  const connection = mongoose.connection;
  connection.db = { collection: (name) => collection(pool, name) };
  connection.onOpen();
  const cleanup = async () => {
    try {
      for (const [table, key, age] of [
        ['socialflows', 'expires', 0],
        ['hiringreviews', 'expires', 0],
        ['hiringaudits', 'at', 180],
      ]) {
        const cutoff = new Date(Date.now() - age * 86400000).toISOString();
        await write(pool, table, (c) =>
          c.query('DELETE FROM career.' + table + " WHERE doc->>'" + key + "' < $1", [cutoff]),
        );
      }
    } catch (error) {
      console.error('Postgres expiration failed', error.code);
    }
  };
  await cleanup();
  const timer = setInterval(cleanup, 60000);
  timer.unref();
  return {
    check: () => check(pool),
    close: async () => {
      clearInterval(timer);
      await pool.end();
      connection.onClose();
    },
  };
}
module.exports = { connect, collection, poolFor, tables, normalize, check };
