const databaseUrl = require('../src/db/url');
require('dotenv').config({ quiet: true });
const { MongoClient } = require('mongoose').mongo;
const { poolFor, tables, normalize } = require('../src/db/postgres');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { isDeepStrictEqual } = require('node:util');

async function transfer(db, client, verify) {
  const collections = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
  if (!collections.includes('users') || collections.some((name) => !tables.has(name)))
    throw Error('Unexpected source collections');
  if (await db.collection('analysisjobs').countDocuments({ status: { $in: ['running', 'queued'] } }))
    throw Error('Drain jobs before copying');
  let total = 0;
  for (const name of tables) {
    if (name === 'socialflows') continue; // pending OAuth state is transient
    const table = 'career.' + name;
    await client.query('LOCK TABLE ' + table + ' IN SHARE ROW EXCLUSIVE MODE');
    if (!verify && (await client.query('SELECT 1 FROM ' + table + ' LIMIT 1')).rowCount)
      throw Error('Target must be empty');
    const source = db.collection(name);
    const count = await source.countDocuments();
    const batch = [];
    let copied = 0;
    async function flush() {
      if (!batch.length) return;
      if (!verify)
        await client.query(
          'INSERT INTO ' +
            table +
            "(id,doc) SELECT item->>'_id',item FROM jsonb_array_elements($1::jsonb) item",
          [JSON.stringify(batch)],
        );
      const result = await client.query('SELECT id,doc FROM ' + table + ' WHERE id=ANY($1::text[])', [
        batch.map((d) => d._id),
      ]);
      const stored = new Map(result.rows.map((r) => [r.id, r.doc]));
      if (!batch.every((d) => isDeepStrictEqual(d, stored.get(d._id)))) throw Error('Document mismatch');
      copied += batch.length;
      batch.length = 0;
    }
    for await (const row of source.find({})) {
      batch.push(normalize(row));
      if (batch.length >= 100) await flush();
    }
    await flush();
    const { rows } = await client.query('SELECT count(*) AS n FROM ' + table);
    if (count !== copied || count !== Number(rows[0].n) || count !== (await source.countDocuments()))
      throw Error('Collection count mismatch');
    console.log(name, copied);
    total += copied;
  }
  await client.query('SET CONSTRAINTS ALL IMMEDIATE');
  console.log('Verified records', total);
}
async function run(mode) {
  if (!['schema', 'check', 'copy', 'verify'].includes(mode) || !databaseUrl())
    throw Error('Supply SUPABASE_DB_URL and schema, check, copy or verify');
  const pool = poolFor(databaseUrl());
  let client, mongo;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    if (mode === 'schema') {
      await client.query(
        readFileSync(resolve(__dirname, '../../supabase/migrations/202701010001_career.sql'), 'utf8'),
      );
    } else {
      if (!process.env.MONGO_URI) throw Error('Supply source MONGO_URI');
      mongo = new MongoClient(process.env.MONGO_URI);
      await mongo.connect();
      await transfer(mongo.db(), client, mode === 'verify');
    }
    await client.query(mode === 'check' ? 'ROLLBACK' : 'COMMIT');
    console.log(mode === 'check' ? 'Rehearsal rolled back' : 'Completed ' + mode);
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client?.release();
    await pool.end();
    await mongo?.close();
  }
}
module.exports = { transfer };
if (require.main === module)
  run(process.argv[2]).catch((error) => {
    console.error(
      'Migration failed',
      error.code || error.name,
      error.table || '',
      error.constraint || '',
      error.constructor === Error && !/password|postgres|mongo/i.test(error.message) ? error.message : '',
    );
    process.exitCode = 1;
  });
