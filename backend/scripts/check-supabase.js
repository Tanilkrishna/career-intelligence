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

function diagnosis(error) {
  const attempts = error.errors?.length ? error.errors : [error];
  if (attempts.every(e => e.syscall === 'connect')) {
    const codes = [...new Set(attempts.map(e => e.code))].join(', ');
    return `TCP connection failed on port 5432 (${codes}, attempts: ${attempts.length}). TLS and authentication were never reached. Check outbound PostgreSQL access from this host.`;
  }
  if (['ENOTFOUND', 'EAI_AGAIN'].includes(error.code)) return 'DNS lookup failed. Check the database hostname.';
  if (error.code === '28P01') return 'PostgreSQL rejected the credentials. Check the username and percent-encoded password.';
  if (/CERT|SELF_SIGNED|UNABLE_TO_VERIFY/.test(error.code || '')) return 'TLS certificate verification failed. Check the hostname and trusted CA.';
  if (error.code === '42501') return 'PostgreSQL denied access to the career schema. Check the backend role.';
  if (['Expected the project direct or session pooler URI on port 5432', 'Supply the Supabase project reference', 'Check schema permissions and RLS'].includes(error.message)) return error.message;
  if (error.message === 'Missing career schema' || error.code === '42P01') return 'Check the career schema migration.';
  return 'Check the configured database URI, connectivity and schema.';
}

if (require.main === module) run().catch(error => {
  console.error('Supabase check failed.', diagnosis(error));
  process.exitCode = 1;
});
module.exports = { diagnosis };
