const databaseUrl = require('../src/db/url');
// Check the intended hosted database without starting workers or seeding data.
require('dotenv').config({ quiet: true });
const { check, poolFor, tables } = require('../src/db/postgres');

async function run() {
  const ref = process.argv[2];
  if (!/^[a-z0-9]{20}$/.test(ref || '')) throw Error('Supply the Supabase project reference');
  const url = new URL(process.env.SUPABASE_TARGET_URL || databaseUrl());
  const direct = url.hostname === 'db.' + ref + '.supabase.co';
  const session = url.hostname.endsWith('.pooler.supabase.com') && url.username.endsWith('.' + ref);
  if ((!direct && !session) || (url.port && url.port !== '5432') || !url.password ||
      !['postgres:', 'postgresql:'].includes(url.protocol) || url.pathname !== '/postgres' ||
      [...url.searchParams.keys()].some(k => k !== 'sslmode')) {
    throw Error('Expected the project direct or session pooler URI on port 5432');
  }
  const pool = poolFor(url.href);
  try {
    await check(pool);
    const { rows } = await pool.query(`
      SELECT tablename FROM pg_tables WHERE schemaname='career' AND rowsecurity
        AND NOT row_security_active(format('career.%I',tablename)::regclass)
        AND has_table_privilege(format('career.%I',tablename),'SELECT')
        AND NOT has_schema_privilege('anon','career','USAGE')
        AND NOT has_schema_privilege('authenticated','career','USAGE')`);
    if (![...tables, 'schema_version'].every(name => rows.some(r => r.tablename === name)))
      throw Error('Check schema permissions and RLS');
    console.log('Supabase connection and private career schema verified.');
  } finally {
    await pool.end();
  }
}
run().catch(e => {
  console.error('Supabase check failed.', e.code || (['Expected','Supply','Check'].includes(e.message.split(' ')[0]) ? e.message : 'Check connectivity, credentials and schema.'));
  process.exitCode = 1;
});
