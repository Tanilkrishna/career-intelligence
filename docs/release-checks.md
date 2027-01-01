# Evidence review release

For current PostgreSQL production checks use the [deployment runbook](deployment.md). The MongoDB exercises below cover legacy compatibility.

Use career-intelligence as the student application. The platform repository maintains its existing assessments and role analysis separately. It does not share identities or data with this app. The two scores measure different things. A role scan describes code found in a sample. Platform skill coverage measures assessed levels against weighted requirements. Neither predicts a job offer.

## Student walkthrough

1. Register and choose a role, technology track, experience and study budget.
2. On the dashboard, run a scan of an original public project or skip it and open Job Match. A profile scan takes up to five original repositories from the 30 most recently updated public entries. Each repository contributes at most eight eligible source files and four manifests. The scanner checks React hooks, Express routes and middleware, Mongoose and selected Node.js calls. A partial sample can miss valid work.
3. Review a résumé in Assessments. Only the derived report and latest quiz results are retained. Use the example in Job Match or paste a posting. Unknown terms can be omitted. Check the original description before acting on the plan.
4. Open file and line links. They point to the live default branch. The sampled blob ID is available in the link title. Exclude third-party contributions for the current comparison. Exclusions do not edit the saved scan. A practice result can still support a requirement independently.
5. Complete a suggested project task and rescan the same target. Compare like-for-like scores only. Removed evidence means a pattern was absent from the new sample. Authorship and proficiency cannot be inferred from the sample.
6. Use Data and privacy to clear saved assessment or scan data separately. Projects and account data have separate lifecycles. Deletion is scoped to the authenticated account. Wait for scans to finish first.

## Release checks

Use a throwaway MongoDB database and separate ports from live services. For existing installs, seed the new role definitions with NODE_ENV=production to skip demo users. Review seed changes to project templates and roles first. Older scores should be rescanned.

- Run npm ci in backend and frontend. Use Node 24 and a running MongoDB. Set MONGO_URI and run npm run seed in backend.
- In backend, set ASSESSMENT_TEST_URI to a disposable MongoDB server and run npm test. Require zero skipped tests for release. The database tests create isolated databases. Run npm run build in frontend.
- Start the backend on port 5000 and Vite on localhost port 5173. Set NODE_USE_ENV_PROXY=1 on Node 24 supporting native environment proxies when HTTPS proxy routing is required.
- From the repository root, run python tests/journey.py with Python Playwright and Chromium at /usr/bin/chromium. The test creates disposable accounts. It checks registration, onboarding, example job matching, résumé review, deletion and horizontal layout at 390 and 1366 pixels.
- Run node backend/scripts/benchmark.js for 40 requests per operation with concurrency four after warmup. Add --github for one live public repository scan. The script creates a local test account. Run it only on a disposable instance.
- In the platform repository run npm ci and npm test under resume-to-job-gap-analyzer/server and npm ci and npm run build under its client. MongoDB Memory Server supports MONGOMS_SYSTEM_BINARY for an installed mongod.

## Release criteria and field validation

Recheck the labeled keyword examples and regression tests after every scoring change. Keep benchmark data separate from real-user accuracy. The synthetic examples exercise known traps. The target of under 5% false positives on independent labeled material remains unverified.

For a pilot, measure completed jobs divided by terminal jobs and p95 time from creation to completion by scan type. Investigate failures before claiming over 98% completion or under 30 seconds at p95. Measure dashboard and résumé p95 separately against targets of one and five seconds. Record sample size, concurrency, cache state and rate limits. One scan cannot establish p95.

For activation, measure the fraction of newly registered students who finish a first job comparison in seven days, with a target above 70%. Measure repeat comparisons and comparable rescans within 30 days. Use consented aggregate counts. Do not collect job descriptions, résumé text or code for analytics. Local browser tests cannot establish demand, retention, institutional adoption or willingness to pay. Defer billing, institutional dashboards and additional scoring systems until these measures justify them.
