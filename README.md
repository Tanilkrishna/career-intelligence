# Career Intelligence

## Version 2.0 · Release candidate

Candidates can save listings from /jobs, track applications at /dashboard/tracker and resume a preparation plan in the same browser tab. Recruiters can preview the workflow at /recruiters. Approved recruiters manage positions and consented reviews at /recruiter.

Read the [release notes](CHANGELOG.md) and [deployment checklist](docs/deployment.md) before enabling public access. The app supports individual recruiter accounts. It does not include subscription billing or shared company workspaces.

[Interface, privacy and accessibility checks](docs/experience.md)

[Recruiter workflow and admin setup](docs/hiring.md) · Candidates can open /access after signing in.

[Development roadmap](ROADMAP.md) · [Migration and rollback](docs/consolidation.md)

Run `npm run setup` once from the repository root. Use `npm run dev`, `npm test` and `npm run build` for the unified application.

[Company research and model setup](docs/company-intelligence.md) · Start at /research before linking GitHub. Run npm run model in backend after installing dependencies.

**Which job requirements can you back up with code?**

Compare a developer job posting with your resume, sampled public GitHub code and practice results. See what supports each match and choose a project that addresses a gap.

## Example

For a full-stack role, React might have both code and quiz evidence. Node.js might appear only on the resume. A useful next step is to identify a Node.js contribution you can explain. Private work and code outside the sample may be missed.

## How it works

- Babel checks selected React, Express, Mongoose and Node.js patterns in up to eight eligible files per repository. A profile scan samples up to five nonempty original public repositories.
- The dashboard compares skill signals to configured role targets. Job Match separately checks requirements from a pasted posting.
- The weekly plan prioritizes gaps and uses your daily study budget. Practice estimates cannot predict time to hire.
- Projects and the optional AI mentor support practice. Recording completion does not verify authorship.

[Release checks](docs/release-checks.md) · [Evidence and limitations](docs/evidence-validation.md) · [Market review](docs/market-review.md) · [Performance and positioning](docs/performance-and-positioning.md)

## Stack

React, Vite, Tailwind CSS, Recharts, Express, Node.js and PostgreSQL with a Mongoose compatibility layer. MongoDB remains available for existing installations. Optional AI enrichment uses Hugging Face.

## 🏁 Installation & Setup

### 1. Prerequisites
- Node.js 24
- PostgreSQL 15+ ([database setup and migration](docs/postgres.md)) or MongoDB for legacy installations
- Optional GitHub token for higher request limits
- Optional Hugging Face token for AI assistance

### 2. Clone & Install
```bash
# Start in the extracted project directory

# Install Backend
cd backend && npm ci && npm run model

# Install Frontend
cd ../frontend && npm ci
```

### 3. Environment Configuration
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
NODE_ENV=development
# Apply the schema in docs/postgres.md before the first start.
SUPABASE_DB_URL=postgresql://localhost/career_intelligence
# Legacy MongoDB only when SUPABASE_DB_URL is unset
# MONGO_URI=mongodb://127.0.0.1:27017/career-intelligence
# Generate with openssl rand -hex 32 and paste the result here
JWT_SECRET=
HF_TOKEN=
GITHUB_TOKEN=
FRONTEND_URL=http://localhost:5173
```

### 4. Start Development
```bash
# In /backend
npm run dev

# In /frontend
npm run dev
```

---

## Role scoring

Up to 600 points come from weighted progress toward mandatory targets, 300 from role skill scores and 100 from engineering baseline signals in a profile scan. The score is a heuristic. It cannot establish proficiency or hiring odds.

### Job matching and assessments

Use Dashboard → Assessments to review pasted resume text or take a three-question practice quiz. Only derived results and detected skill names are stored. Resubmit older resumes to enable skill matching.

Dashboard → Job match compares a pasted posting with the signed-in account's evidence. The rule-based parser recognizes 23 skill names and common aliases. It can miss qualifications, negations and alternatives. Review detected priorities before acting on them. Coverage counts a current code pattern or at least two correct practice answers. Conflicting code and quiz results remain open. Rescan older React results to check hook origins. It does not estimate interview or hiring probability.

Production requires a unique JWT_SECRET of at least 32 bytes. Existing sessions need a fresh login after upgrading. Development uses a temporary key when a suitable secret is absent.

Run backend tests with `npm test --prefix backend`. Set ASSESSMENT_TEST_URI to a local MongoDB test server to include the authenticated integration test. It creates and removes a uniquely named test database.

### PDF import, practice and weekly planning

Assessments reads text PDFs locally using PDF.js (5 MB, 10 pages maximum). Review extracted text before submitting. Scans need external OCR or manual entry. Practice quizzes cover React, Node.js, MongoDB, Express, JavaScript and TypeScript.

Job match creates a seven-day plan from recognized requirements. It prioritizes required evidence gaps, then unspecified and preferred skills. Daily sessions use the profile time budget up to 120 minutes, defaulting to 30 minutes. Plans are regenerated on comparison and are not stored.

### Deployment checks

See the [production release runbook](docs/deployment.md) for the single-origin Node.js service, required production settings, local rehearsal and rollback. Run `npm run release` in a clean build workspace. It does not deploy.

### Background scan recovery

New analysis jobs are stored in the configured database with a normalized public GitHub target. The worker starts after database initialization and index creation. PostgreSQL indexes are created by the schema migration. Legacy MongoDB installations create indexes at startup. The readiness endpoint waits for worker initialization. Keep a consistent JWT_SECRET across restarts to preserve login sessions.

Each API process polls every two seconds and runs up to four scans concurrently. A partial unique index limits running jobs to one per account. Workers renew a 60-second claim every 20 seconds. After an interruption another worker can recover the job when that claim expires. Up to three scan attempts are allowed. Operational errors such as a missing repository end the job. Terminal jobs discard the stored target and lease details.

A recovered scan may repeat GitHub reads. Score history uses the job ID to prevent duplicate score entries. Individual skill updates and the final score are separate writes, so a mid-scan crash may temporarily leave partially updated skills. Jobs queued before this upgrade lack a saved target and cannot be resumed. Drain old workers before rollout. Startup marks older unfinished legacy jobs failed if they have been idle for at least 15 minutes.

The dashboard stores the accepted job ID in tab-scoped session storage. Reloading the same tab reconnects to status polling. Closing the tab does not stop the backend job. If polling times out after five minutes, refreshing the dashboard reconnects.
## Sentry monitoring

The React client and Express API use separate public Sentry DSNs. Override them with
`VITE_SENTRY_DSN` at frontend build time or `SENTRY_DSN` at API startup.
Set either to an empty string to disable reporting for that service.

Set `NODE_ENV=production` on the deployed API. Vite uses its build mode.
Development samples all traces and production samples 10%. Errors are unsampled.
For release tracking, set `VITE_SENTRY_RELEASE` and `SENTRY_RELEASE` to the commit SHA.

To resolve minified frontend stack traces, provide `SENTRY_AUTH_TOKEN` as a private
build secret with source map upload access to career-intelligence-i2.
Run `npm run build` from frontend. The Vite plugin uploads hidden source maps to
career-intelligence-frontend and removes them from dist. Without the token the
build skips map generation and upload. The API runs JavaScript directly.
