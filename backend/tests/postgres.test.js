const test = require('node:test');
const assert = require('node:assert/strict');
const { Types } = require('mongoose');
const { setup } = require('./database');
const { poolFor, tables } = require('../src/db/postgres');
const { transfer } = require('../scripts/postgres');

test(
  'PostgreSQL migration validates links, rolls back, preserves IDs and rejects nonempty destinations',
  { skip: !process.env.PG_TEST_ADMIN_URL },
  async (t) => {
    const close = await setup();
    const pool = poolFor(close.url);
    const client = await pool.connect();
    t.after(async () => {
      await client.query('ROLLBACK');
      client.release();
      await pool.end();
      await close();
    });
    const user = { _id: new Types.ObjectId(), email: 'import@example.org', accessRole: 'candidate' };
    const score = { _id: new Types.ObjectId(), userId: new Types.ObjectId(), history: [{ at: new Date() }] };
    const data = { users: [user], careerscores: [score] };
    const source = {
      listCollections: () => ({ toArray: async () => Object.keys(data).map((name) => ({ name })) }),
      collection: (name) => ({
        find: () => data[name] || [],
        countDocuments: async () => data[name]?.length || 0,
      }),
    };
    const security = await client.query(
      "SELECT tablename,rowsecurity FROM pg_tables WHERE schemaname='career'",
    );
    for (const table of tables) assert.ok(security.rows.some((r) => r.tablename === table && r.rowsecurity));
    await client.query('BEGIN');
    await assert.rejects(transfer(source, client, false), { code: '23503' });
    await client.query('ROLLBACK');
    score.userId = user._id;
    await client.query('BEGIN');
    await transfer(source, client, false);
    await client.query('COMMIT');
    const result = await client.query('SELECT user_id,doc FROM career.careerscores');
    assert.equal(result.rows[0].user_id, user._id.toString());
    assert.equal(result.rows[0].doc.history[0].at, score.history[0].at.toISOString());
    await client.query('BEGIN');
    await transfer(source, client, true);
    await assert.rejects(transfer(source, client, false), /must be empty/);
    await client.query('ROLLBACK');
  },
);
