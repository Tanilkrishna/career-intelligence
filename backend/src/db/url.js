// Keep the explicit URL first so test and maintenance overrides stay isolated.
module.exports = function databaseUrl(env = process.env) {
  return env.SUPABASE_DB_URL || env.SUPABASE_URI || env.supabase_uri;
};
