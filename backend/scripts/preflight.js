const databaseUrl = require('../src/db/url');
// Read-only release checks. Configuration values, user records and URLs stay out of logs.
const { validate } = require('../src/production');
const { check, poolFor, tables } = require('../src/db/postgres');
const { getModel } = require('../src/modules/intelligence/preparation');

async function run() {
  validate({ ...process.env, SERVE_UI: '1' });
  const pool = poolFor(databaseUrl());
  try {
    await check(pool);
    const result = await pool.query(`
      SELECT tablename, rowsecurity,
        has_table_privilege(format('%I.%I',schemaname,tablename),'SELECT') AND
        has_table_privilege(format('%I.%I',schemaname,tablename),'INSERT') AND
        has_table_privilege(format('%I.%I',schemaname,tablename),'UPDATE') AND
        has_table_privilege(format('%I.%I',schemaname,tablename),'DELETE') AS permitted,
        row_security_active(format('%I.%I',schemaname,tablename)::regclass) AS filtered
      FROM pg_tables WHERE schemaname = 'career'`);
    for (const table of tables) {
      const info = result.rows.find((row) => row.tablename === table);
      if (!info?.rowsecurity || !info.permitted || info.filtered)
        throw new Error('Check RLS and service permissions for career.' + table);
    }
    console.log('PostgreSQL schema, table access and RLS settings passed');
  } catch (err) {
    console.error('Database preflight failed', err.code || err.name);
    process.exitCode = 1;
    return;
  } finally {
    await pool.end();
  }
  const embed = await getModel();
  if (!embed || (await embed(['career']))[0]?.length !== 384) throw new Error('Local model unavailable');
  console.log('Frontend and local model passed');
  for (const provider of ['GOOGLE', 'GITHUB', 'LINKEDIN'])
    console.log(
      provider,
      process.env['OAUTH_' + provider + '_ID'] ? 'configured, requires consent test' : 'disabled',
    );
}
run().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
