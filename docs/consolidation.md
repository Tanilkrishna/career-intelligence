# Consolidation and rollback

Use Node 22.12+ and MongoDB. From the root run `npm run setup`, configure the server as described in the README, then run `npm run dev`. Run `npm test` and `npm run build`. Set ASSESSMENT_TEST_URI to a disposable local MongoDB server to include database integration checks. Vitest uses mongodb-memory-server and can use MONGOMS_SYSTEM_BINARY. With a disposable running app and Python Playwright plus Chromium, run tests/readiness.py, tests/journey.py and tests/company_journey.py. Public lookups need network access.

## Rehearse on snapshots

Back up both databases and record both release revisions and their original secret references. Stop writes and drain workers before taking consistent snapshots. Use read-only credentials for PRIMARY_MONGO_URI and PLATFORM_MONGO_URI, each with an explicit database name. Give STAGING_MONGO_URI access only to a fresh database named unified_stage_ followed by a unique suffix. Inject credentials through your secret manager.

```sh
node backend/scripts/migrate-platform.js --dry-run
node backend/scripts/migrate-platform.js --apply
node backend/scripts/migrate-platform.js --check-rollback
```

The dry run validates platform references and account collisions and prints planned additions. It does not test writes or indexes. Resolve duplicate identifiers or normalized email addresses with verified account ownership on a working copy. Never link accounts by email alone. Apply copies ordinary primary collections and indexes, then imports the platform records. For a failed apply, quarantine the incomplete staging database and retry with a fresh name. Size memory for the platform corpus and both account lists before running.

Matching skill and role names reuse primary IDs and definitions. Existing question keys win. In-flight tests must restart. Bcrypt hashes, profiles, skill levels and milestone records carry over. The last 30 platform résumé scores appear as history. Original résumé text, files and detailed reviews remain in the old database. Run a fresh review for a current report. Server sessions require a fresh login after switching keys.

## Cutover gate and rollback

Compare source and destination counts against the printed additions. Inspect sample profile references and ownership. Start the unified app in isolation with MONGO_URI pointing to staging and a fresh JWT secret. Check login from each source, score history, résumé deletion, test submission and milestone persistence. Confirm no queued scans remain. Repeat on final frozen snapshots if rehearsal data is stale.

The rollback check verifies both original account collections are reachable. It does not switch traffic. Before admitting writes, route traffic to the unified app and smoke test with controlled accounts. On failure, stop the unified app and worker, restore both prior revisions with their original database and secret references, restore routing and verify sign-in. If writes have resumed, freeze them and reconcile post-cutover changes first to avoid losing progress. Retain restricted backups according to the data retention policy.
