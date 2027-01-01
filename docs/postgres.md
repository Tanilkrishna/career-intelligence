# Local PostgreSQL for Career Intelligence

The backend accepts SUPABASE_URI or supabase_uri when SUPABASE_DB_URL is empty. Set only one of these server-side secrets. SUPABASE_TARGET_URL is used exclusively by the connection check.

The API uses PostgreSQL when the backend has a nonempty SUPABASE_DB_URL. The name also works for a local PostgreSQL database. The frontend continues to call Express. No Supabase account or browser database key is required. Without the URL, the legacy MongoDB path remains available. A connection failure never triggers a switch to MongoDB.

## New local installation

Use a dedicated PostgreSQL database and owner. With PostgreSQL running, create the database using a local account with permission to create databases.

```sh
createdb career_intelligence
cd backend
npm ci
```

Set SUPABASE_DB_URL in backend/.env to the local connection URI, for example postgresql://localhost/career_intelligence if your PostgreSQL authentication permits it. Keep credentials out of source control. From backend run the following once for an empty database.

```sh
npm run db:postgres -- schema
npm run dev
```

The startup process seeds empty catalogs and skips sample accounts. GET /api/v1/ready checks the database schema and the worker. If the schema already exists, skip the schema command. The SQL file under supabase/migrations is the same migration. Do not run it twice.

## Moving an existing MongoDB installation

1. Back up MongoDB. Pause writes, drain scans and stop API instances and workers. Keep the MongoDB server running. Use an explicit source database name in MONGO_URI and an empty, dedicated target in SUPABASE_DB_URL. Run the schema step above without starting the app.
2. Run the following from backend.

```sh
npm run db:postgres -- check
npm run db:postgres -- copy
npm run db:postgres -- verify
```

3. Check performs a transaction and rolls back. Copy requires an empty target and commits after comparison and foreign key checks. Verify compares each normalized document and all table counts. Resolve conflicting email addresses, orphaned records or unexpected source collections before retrying. Keep writers stopped throughout. Transient OAuth handoffs are excluded. Users with an unfinished handoff must restart it.
4. Start the API with SUPABASE_DB_URL set. Check readiness and test an existing account. Keep the MongoDB backup offline. Before accepting new writes, rollback consists of stopping the API, unsetting SUPABASE_DB_URL and restarting with the original MongoDB. After new writes, reconcile the two datasets first. There is no dual write or automatic reverse migration.

## Storage and access

The private career schema has 17 application tables and a version table. JSONB retains nested evidence and progress. Generated columns provide relational ownership and foreign keys. PostgreSQL enforces unique emails, social identities, invitations and active job leases. IDs are preserved as text and dates are UTC ISO strings. The API still uses Mongoose validation, existing JWT authentication and its authorization checks. The database adapter translates the operations used by these models. It narrows indexed candidates in SQL and evaluates remaining document filters with Mingo. Operations on a table serialize writes using a transaction advisory lock. Benchmark large datasets and add SQL paths for new high-volume queries before scaling.

All tables have row security enabled with no public policies. The local backend connects as the dedicated database owner, which bypasses row security. Never expose this connection to the browser or add career to exposed API schemas. Authentication, résumé storage and embeddings are unchanged. The schema uses standard PostgreSQL and does not require hosted Supabase services.

## Tests

Set PG_TEST_ADMIN_URL to a disposable local PostgreSQL admin database URI with permission to create and drop databases. Run npm test from backend. Each PostgreSQL integration suite creates its own randomly named database and removes it afterward. The older cross-MongoDB migration test separately needs ASSESSMENT_TEST_URI. Omit PG_TEST_ADMIN_URL to run the original MongoDB tests.

## Fresh Supabase project

Apply the repository migration once to an empty project. Keep career outside the Data API. In Connect, choose Session pooler on port 5432 for IPv4, or Direct for IPv6. Use the PostgreSQL password, URL-encoded, and keep the URI server-side.

Set SUPABASE_TARGET_URL in the ignored backend/.env to test the destination without changing the running app. Run `node scripts/check-supabase.js PROJECT_REF` from backend. It requires outbound PostgreSQL access and validates TLS, schema and access isolation. If needed, set SUPABASE_CA_FILE to the trusted provider CA file.

After verification replace SUPABASE_DB_URL with the tested URI, remove SUPABASE_TARGET_URL and restart the backend. Check /api/v1/ready. The empty database gets the application catalog on startup. Local accounts and sessions are not transferred. Keep the previous URI separately for rollback.
