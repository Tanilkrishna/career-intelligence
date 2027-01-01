const mongoose = require('mongoose');
const fs = require('node:fs');
const path = require('node:path');
const { poolFor, connect, tables } = require('../src/db/postgres');
const url = process.env.PG_TEST_ADMIN_URL;
exports.enabled = !!(url || process.env.ASSESSMENT_TEST_URI);
exports.setup = async function () {
  const name = 'ci_test_' + new mongoose.Types.ObjectId();
  if (!url) {
    await mongoose.connect(process.env.ASSESSMENT_TEST_URI, { dbName: name });
    const close = async () => {
      if (mongoose.connection.name === name) await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    };
    close.nameOfDatabase = name;
    return close;
  }
  const admin = poolFor(url);
  await admin.query('CREATE DATABASE ' + name);
  const target = new URL(url);
  target.pathname = '/' + name;
  const pool = poolFor(target.href);
  mongoose.set('autoCreate', false);
  mongoose.set('autoIndex', false);
  let db;
  async function close() {
    if (db) await db.close();
    await pool.end();
    await admin.query('DROP DATABASE ' + name);
    await admin.end();
  }
  try {
    await pool.query(
      fs.readFileSync(path.resolve(__dirname, '../../supabase/migrations/202701010001_career.sql'), 'utf8'),
    );
    db = await connect(target.href);
    close.url = target.href;
    close.clear = () => pool.query('TRUNCATE ' + [...tables].map((t) => 'career.' + t).join(','));
    return close;
  } catch (error) {
    await close();
    throw error;
  }
};
