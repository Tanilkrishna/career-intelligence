# Career Intelligence release runbook

## Version 2.0 release gates

1. Confirm the operator, support and privacy contacts, applicable jurisdiction, deletion process and retention periods. Review /terms and /privacy with counsel and replace preview wording before launch.
2. Rotate any previously disclosed Google, GitHub and LinkedIn credentials. Configure the final HTTPS callbacks using [the social login guide](../SOCIAL_LOGIN.md). Test login, cancellation, first registration and duplicate registration for each provider on the intended origin.
3. Verify PostgreSQL from the target network. For Supabase run `node scripts/check-supabase.js crwbeuyaztmxjcuhiccj` in backend with the target URI and trusted CA configured. The read-only HTTPS skills pilot cannot serve the full app. Keep the preview database separate.
4. Confirm backups and a restore rehearsal. Follow [admin setup](hiring.md) and check that a second recruiter cannot see a private invitation. Test withdrawal and expiry. Monitor readiness, worker failures and rate limits.
5. Run the build, preflight and smoke checks below. Run `python3 tests/workspaces.py` with local Chromium and Playwright for simulated workspace interactions and `python3 tests/plan_resume.py` against the local seeded service on port 3000 for real posting analysis.

### Upgrade and rollback

Version 2 adds optional opportunities and trackerRevision fields to existing user documents. No additional tables are required for an initialized version 1 database. For rollback, stop writes, take a backup, switch the UI and API together to the previous known-good build and smoke-test sign-in and sharing. The older UI cannot manage saved listings. Preserve the new fields and verify them before resuming writes. Avoid restoring an older snapshot over newer user activity.

## Target

One long-running Linux service on Node.js 24 behind an HTTPS reverse proxy, serving the Vite build and Express API on one origin. The service also runs the scan worker and CPU MiniLM inference. Use PostgreSQL 15 or later. The compatibility layer stores documents in JSONB, enforces relational constraints and performs some filtering in memory. Begin with one instance. Measure memory, database latency and worker throughput before scaling. Rate limits are process-local. A static-only host or a short-lived serverless function cannot run this release alone.

## Prepare without publishing

Run from the repository root in a clean build workspace. Never run the clean install over a live application. The build requires access to the npm registry and the pinned Hugging Face model files unless already cached.

```sh
npm run release
```

This installs the frontend build tools, builds with /api/v1, installs production backend dependencies with optional GPU installation disabled, verifies the pinned model checksums and audits dependencies. The release archive includes frontend/dist and backend/scratch/models. It excludes credentials, databases and node_modules. Rebuild with the command above, or keep the included artifacts and install runtime packages only on Node 24.

```sh
ONNXRUNTIME_NODE_INSTALL=skip npm ci --omit=dev --prefix backend
npm run model --prefix backend
```

Use the same CPU architecture and operating system at build and runtime for native packages. Retain the root package.json, backend/package*.json, backend/src, backend/scripts, backend/node_modules, backend/scratch/models, frontend/dist and supabase/migrations. Run as an unprivileged OS user. Never serve the repository root.

## Operator inputs before launch

Inject production settings through the hosting secret manager. Do not copy the preview .env file or data. The startup script sets NODE_ENV=production and SERVE_UI=1. The local preview and hosted environment must have separate database credentials, signing keys and OAuth apps.

| Setting | Required value |
| --- | --- |
| FRONTEND_URL | Canonical HTTPS origin without trailing slash or path |
| SUPABASE_DB_URL | Private server-side PostgreSQL URI for a dedicated persistent database. The name also works with standard PostgreSQL. Remote connections verify TLS. |
| JWT_SECRET | Stable random key generated privately with openssl rand -hex 32. Changing it invalidates sessions. |
| TRUST_PROXY_HOPS | Default 0. Set to 1 only behind one trusted proxy that overwrites forwarded headers. Block direct access to the upstream. |
| PORT and HOST | Defaults 5000 and 0.0.0.0. Use the service's internal bind address. |
| SUPABASE_CA_FILE | Optional mounted CA certificate for remote PostgreSQL |
| RESEARCH_USER_AGENT | Supply a real application contact before using live SEC research. |
| GITHUB_TOKEN, BRAVE_SEARCH_API_KEY, HF_TOKEN | Optional. Scope tokens minimally. Review external data handling before enabling AI enrichment. |

**Social login is optional.** Leave both ID and secret unset for each disabled provider. Revoke the previously exposed credentials and use fresh provider secrets. Follow [social login setup](../SOCIAL_LOGIN.md). Set OAUTH_API_URL to FRONTEND_URL plus /api/v1 and register /api/v1/auth/social/{google,github,linkedin}/callback at the production origin with the respective provider. Confirm consent, cancellation, duplicate handling and first-time registration with real test accounts. Do not log callback query strings.

## Database and launch gates

1. Keep development data local. For an empty production database, configure backups and test a restore. Apply the versioned SQL once using a dedicated schema owner with permission to create the career schema. The backend uses a trusted owner connection and application authorization. Do not give browser roles access. If importing existing data, use the [migration and rollback procedure](postgres.md) instead. Do not seed demo users or import preview accounts.
2. With runtime variables exported, apply the schema only to the intended new target using `npm run db:postgres --prefix backend -- schema`. Do not repeat on a database with the migration already applied. Never set test database variables on a live service.
3. Run `npm run preflight` against the intended configured environment. This reads the schema, checks role access and RLS, validates the build and runs a local inference. It does not apply migrations or contact OAuth providers.
4. In a separate test workspace with a disposable local PostgreSQL server, set PG_TEST_ADMIN_URL to its local admin URI. Run `npm run smoke`. It creates a randomly named database, applies the migration, runs a loopback server, checks assets, API, cookies and shutdown, then removes the test database. For the complete suite install backend dev dependencies with `ONNXRUNTIME_NODE_INSTALL=skip MONGOMS_DISABLE_POSTINSTALL=1 npm ci --include=dev --prefix backend`, set ASSESSMENT_TEST_URI to a separate disposable MongoDB server for two legacy tests and run `npm test`. Remove dev dependencies from the runtime build.
5. Before allowing real users, review account recovery, email verification, data retention and privacy disclosures. Verify recruiter approval with a manually verified administrator. Ensure production monitoring redacts authorization headers, cookies, submitted postings, résumés and secrets.

## Only after launch approval

Start with `npm start` from the root. Forward the entire origin including /api and all deep links. Terminate TLS at the proxy, preserve Set-Cookie, avoid caching private API responses and allow at least 30 seconds for shutdown. Use GET /api/v1/health for liveness and GET /api/v1/ready for traffic readiness. Allow startup time for catalog creation. Alert on readiness failures, error rates, stalled scans and database saturation. Verify DNS, TLS, cookie refresh, real provider callbacks, research and one representative scan through the final origin. Load-test before increasing traffic.

Keep the previous release and a tested backup. For rollback, stop incoming writes, drain jobs, check schema compatibility and revert the application. Restore data only after assessing newer writes. Switching to the old MongoDB copy after new PostgreSQL writes would lose those updates.
