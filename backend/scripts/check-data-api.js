// Exercise the hosted catalog without starting the app or changing its database.
require('dotenv').config({ quiet: true });
const endpoint = 'https://crwbeuyaztmxjcuhiccj.supabase.co/rest/v1/career_skill_catalog?select=id,name&order=name';

async function checkCatalog() {
  const apikey = process.env.SUPABASE_SECRET_KEY;
  if (!apikey?.startsWith('sb_secret_')) throw Error('Set SUPABASE_SECRET_KEY on the backend.');
  const options = () => ({ redirect: 'error', signal: AbortSignal.timeout(12000) });
  const guest = await fetch(endpoint, options());
  console.log('No API key HTTP', guest.status);
  if (![401, 403].includes(guest.status)) throw Error('Unexpected guest response.');
  const response = await fetch(endpoint, { ...options(), headers: { apikey } });
  console.log('Backend HTTP', response.status);
  if (!response.ok) throw Error('Catalog request failed.');
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length || !rows.every(row =>
    row && Object.keys(row).length === 2 && typeof row.id === 'string' &&
    typeof row.name === 'string' && row.name.trim()) ||
    new Set(rows.map(row => row.id)).size !== rows.length) throw Error('Invalid catalog.');
  console.log('Verified skills', rows.length);
}

checkCatalog().catch(() => {
  console.error('Data API check failed. Check the server key, HTTPS access and catalog migration.');
  process.exitCode = 1;
});
