# Career Intelligence Platform

A full-stack micro-frontend career development platform with three independent React applications backed by a single shared Express API and MongoDB database. Users evaluate their resumes, declare and verify skills through testing, identify gaps against target job roles, receive deterministic readiness scores, and follow personalized learning roadmaps.

> **Design Philosophy:** All scoring is algorithmic and deterministic — AI is used only for generating natural-language explanations via templates, never LLM API calls.

---

## Architecture Overview

```
┌──────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐
│  Skill Analysis App  │   │  Career Roadmap App   │   │ Resume Evaluation App│
│   React (port 3000)  │   │   React (port 3001)   │   │   React (port 3002)  │
│                      │   │                       │   │                      │
│ • Skill declaration  │   │ • Goal selection      │   │ • Resume upload/paste│
│ • Skill testing      │   │ • Roadmap visual      │   │ • 7-dimension scoring│
│ • Gap analysis       │   │ • Readiness scoring   │   │ • Issue detection    │
│ • Verified levels    │   │ • Progress tracking   │   │ • ATS feedback       │
└─────────┬────────────┘   └──────────┬────────────┘   └──────────┬───────────┘
          │  /api proxy               │  /api proxy               │  /api proxy
          └──────────────┐  ┌─────────┘  ┌────────────────────────┘
                         ▼  ▼            ▼
                ┌──────────────────────────┐
                │      Shared Backend      │
                │    Express (port 5000)   │
                │                          │
                │  • JWT Authentication    │
                │  • Zod Validation        │
                │  • Deterministic Scoring │
                │  • Roadmap Generation    │
                │  • Resume Evaluation     │
                │  • Template-based AI     │
                └────────────┬─────────────┘
                             │
                             ▼
                ┌──────────────────────────┐
                │         MongoDB          │
                │   Unified Career Profile │
                │   + Evaluation History   │
                └──────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend (all 3 apps)** | React 19, React Router 7 (data router), Vite 6, Axios, Lucide React |
| **Career Roadmap extras** | Recharts (charts/gauges) |
| **Backend** | Node.js, Express 4, Mongoose, Multer, pdf-parse |
| **Database** | MongoDB with Mongoose ODM |
| **Authentication** | JWT (jsonwebtoken) + bcryptjs |
| **Validation** | Zod (server-side, all mutating endpoints) |
| **Security** | Helmet, CORS, express-rate-limit, compression |
| **Testing** | Vitest, Supertest, MongoDB Memory Server |
| **Dev Tools** | Nodemon, Concurrently, Morgan |
| **Styling** | Plain CSS with CSS variables (dark theme) |

---

## Port Allocation

| Service | Port | Directory |
|---------|------|-----------|
| Skill Analysis App | 3000 | `resume-to-job-gap-analyzer/client/` |
| Career Roadmap App | 3001 | `Career/career-roadmap-app/` |
| Resume Evaluation App | 3002 | `resume-evaluation/` |
| Shared Backend | 5000 | `resume-to-job-gap-analyzer/server/` |

---

## Getting Started

### Prerequisites

- **Node.js** 18+
- **MongoDB** (local instance or MongoDB Atlas)

### Installation

```bash
# 1. Clone the repository
git clone <repository-url>
cd App

# 2. Install Skill Analysis App + Backend dependencies
cd resume-to-job-gap-analyzer
npm run install-all

# 3. Install Career Roadmap App dependencies
cd ../Career/career-roadmap-app
npm install

# 4. Install Resume Evaluation App dependencies
cd ../../resume-evaluation
npm install
```

### Configure Environment

```bash
cp resume-to-job-gap-analyzer/server/.env.example resume-to-job-gap-analyzer/server/.env
```

Edit `.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/career-intelligence
JWT_SECRET=your-secure-secret-key
CORS_ORIGIN=http://localhost:3000,http://localhost:3001,http://localhost:3002
```

### Seed the Database

```bash
cd resume-to-job-gap-analyzer
npm run seed
```

Seeds **11 skills** (React, JavaScript, CSS, Node.js, TypeScript, Git, SQL, Statistics, Python, Data Wrangling, Machine Learning), **150 questions per skill** across 3 difficulty levels, and **5 job roles**.

### Start All Services

```bash
# Terminal 1 — Backend (port 5000)
cd resume-to-job-gap-analyzer
npm run server

# Terminal 2 — Skill Analysis App (port 3000)
cd resume-to-job-gap-analyzer
npm run client

# Terminal 3 — Career Roadmap App (port 3001)
cd Career/career-roadmap-app
npm run dev

# Terminal 4 — Resume Evaluation App (port 3002)
cd resume-evaluation
npm run dev
```

### Run Tests

```bash
cd resume-to-job-gap-analyzer
npm test
```

---

## Cross-App Communication

```
Resume Evaluation (3002)     Skill Analysis (3000)          Career Roadmap (3001)
        │                            │                           │
        │ POST /api/resume-eval      │ POST /api/skill-analysis  │
        │──────────────────►         │──────────────────────►    │
        │                            │                           │
        │     Updates CareerProfile  │  Updates CareerProfile    │
        │     ┌──────────────────────┼───────────────────────┐   │
        │     │         MongoDB: CareerProfile               │   │
        │     └──────────────────────┼───────────────────────┘   │
        │                            │                           │
        │         Shared JWT (localStorage)                      │
        │◄───────────────────────────┼───────────────────────────┤
        │         Sidebar Links (same-tab navigation)            │
        │◄───────────────────────────┼───────────────────────────┤
```

- All three apps share the **same JWT token** via `localStorage`.
- All apps proxy `/api` requests to `http://localhost:5000`.
- Sidebar navigation links allow seamless same-tab switching between apps.
- The **Skill Analysis** app pushes processed data via `POST /api/skill-analysis`.
- The **Resume Evaluation** app pushes scores via `POST /api/resume-evaluation/evaluate`.
- The **Career Roadmap** app reads from `GET /api/career/*` endpoints.

---

## API Routes

### Authentication — `/api/auth`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | No | Create new user account |
| `POST` | `/api/auth/login` | No | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Yes | Get current authenticated user |
| `PUT` | `/api/auth/profile` | Yes | Update user profile (name, location, role) |

### Skills — `/api/skills`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/skills` | Yes | List all available skills from catalog |
| `POST` | `/api/skills/declare` | Yes | Declare a skill with claimed level |
| `GET` | `/api/skills/user` | Yes | Get current user's declared skills |

### Testing — `/api/tests`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/tests/:skillId` | Yes | Get test questions for a skill |
| `POST` | `/api/tests/submit` | Yes | Submit test answers, receive verified level |

### Gap Analysis — `/api/gap-analysis`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/gap-analysis/roles` | Yes | List available job roles |
| `GET` | `/api/gap-analysis/:jobRoleId` | Yes | Analyze skill gaps for a specific role |

### Cross-App Bridge — `/api/skill-analysis`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/skill-analysis` | Yes | Bridge: Skill Analysis → Career Roadmap (sends verified skills + gap results) |

### Career — `/api/career`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/career/profile` | Yes | Create or update career profile (upsert) |
| `GET` | `/api/career/profile` | Yes | Get career profile |
| `GET` | `/api/career/roadmap` | Yes | Get personalized roadmap for target role |
| `GET` | `/api/career/readiness` | Yes | Get job readiness score and breakdown |
| `POST` | `/api/career/progress` | Yes | Toggle milestone completion |
| `GET` | `/api/career/progress` | Yes | Get progress history |

### Resume Evaluation — `/api/resume-evaluation`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/resume-evaluation/evaluate` | Yes | Submit resume (PDF upload or text paste) for 7-dimension evaluation |
| `GET` | `/api/resume-evaluation/latest` | Yes | Get most recent evaluation |
| `GET` | `/api/resume-evaluation/history` | Yes | Get evaluation history (paginated) |
| `GET` | `/api/resume-evaluation/:id` | Yes | Get a specific evaluation by ID |

---

## Database Models

### User

| Field | Type | Description |
|-------|------|-------------|
| `email` | String | Unique, lowercase, trimmed |
| `passwordHash` | String | Bcrypt-hashed password |
| `name` | String | Display name |
| `location` | String | User location |
| `role` | String | Current role / title |
| `createdAt` | Date | Auto-generated |
| `updatedAt` | Date | Auto-generated |

### Skill

| Field | Type | Description |
|-------|------|-------------|
| `name` | String | Skill name (e.g., "JavaScript") |
| `category` | String | Category grouping (e.g., "Frontend") |

### UserSkill

| Field | Type | Description |
|-------|------|-------------|
| `userId` | ObjectId → User | Owner |
| `skillId` | ObjectId → Skill | Referenced skill |
| `claimedLevel` | Enum | `beginner` · `intermediate` · `advanced` |
| `verifiedLevel` | Enum | `beginner` · `intermediate` · `advanced` · `unverified` |
| `topicScores` | Map<String, Number> | Per-topic breakdown from test |
| `lastTestedAt` | Date | Last test date |
| `resumeMentioned` | Boolean | Whether skill was detected from resume |
| `resumeMentionedAt` | Date | When detected from resume |

**Index:** Compound unique on `{ userId, skillId }`

### Question

| Field | Type | Description |
|-------|------|-------------|
| `skillId` | ObjectId → Skill | Parent skill |
| `level` | Enum | `beginner` · `intermediate` · `advanced` |
| `topic` | String | Topic within the skill |
| `text` | String | Question text |
| `options` | [String] | Exactly 4 answer choices |
| `correctAnswer` | Number | Index of correct option (0–3) |

**Index:** Compound on `{ skillId, level }`

### JobRole

| Field | Type | Description |
|-------|------|-------------|
| `roleName` | String | Target role title (unique) |
| `requiredSkills` | Array | `{ skillId, minimumLevel, importance }` |

Importance values: `core` · `secondary` · `nice-to-have`

### CareerProfile

| Field | Type | Description |
|-------|------|-------------|
| `userId` | ObjectId → User | Owner (unique) |
| `targetRoleId` | ObjectId → JobRole | Target job role |
| `targetRoleName` | String | Target role name |
| `readinessScore` | Number | Computed readiness (0–100) |
| `readinessBreakdown` | Object | `{ skillCoverage, projectRelevance, experienceWeight, resumeQuality }` |
| `interpretation` | String | Human-readable level |
| `roadmap` | [Phase] | 4-phase learning roadmap with milestones |
| `progressHistory` | [ProgressEntry] | Timestamped progress log |
| `estimatedTotalWeeks` | Number | Roadmap duration (adaptive: 18–26 weeks) |
| `currentPhase` | Number | Index of current active phase |
| `completionPercentage` | Number | Overall progress percentage |
| `yearsExperience` | Number | User's years of experience (0–50) |
| `projectCount` | Number | Number of projects (0–100) |
| `resumeQualityScore` | Number | Self-reported resume quality (1–10) |
| `atsScore` | Number | ATS compatibility score (0–100) |
| `sectionScore` | Number | Resume section score (0–100) |
| `skillMatchScore` | Number | Keyword match score (0–100) |
| `experienceScore` | Number | Experience description score (0–100) |
| `impactScore` | Number | Impact metrics score (0–100) |
| `projectScore` | Number | Project description score (0–100) |
| `consistencyScore` | Number | Formatting consistency score (0–100) |
| `finalResumeScore` | Number | Composite resume score (0–100) |
| `structureScore` | Number | Alias for sectionScore (backward compat) |
| `keywordScore` | Number | Alias for skillMatchScore (backward compat) |
| `formattingScore` | Number | Alias for consistencyScore (backward compat) |
| `resumeQualityComposite` | Number | Alias for finalResumeScore (backward compat) |
| `lastValidatedAt` | Date | Last resume evaluation date |
| `detectedSkills` | [String] | Skills detected from resume |
| `missingSections` | [String] | Resume sections not found |
| `improvementSuggestions` | [String] | Generated suggestions |
| `evaluatedAt` | Date | Evaluation timestamp |
| `readinessSnapshots` | [Snapshot] | Historical score snapshots (max 90) |

### ResumeEvaluation

| Field | Type | Description |
|-------|------|-------------|
| `userId` | ObjectId → User | Owner |
| `inputType` | Enum | `upload` · `text` |
| `resumeText` | String | Extracted or pasted text |
| `fileName` | String | Original filename (if uploaded) |
| `resumeHash` | String | Content hash for deduplication |
| `contentUnchanged` | Boolean | Whether content matches previous eval |
| `sectionScore` | Number | Section coverage (0–100) |
| `atsScore` | Number | ATS compatibility (0–100) |
| `skillMatchScore` | Number | Keyword relevance (0–100) |
| `experienceScore` | Number | Experience quality (0–100) |
| `impactScore` | Number | Impact metrics (0–100) |
| `projectScore` | Number | Project quality (0–100) |
| `consistencyScore` | Number | Formatting consistency (0–100) |
| `finalScore` | Number | Overall composite (0–100) |
| `issues` | [Issue] | `{ category, severity, message, suggestion }` |
| `detectedSections` | [String] | Sections found in resume |
| `missingSections` | [String] | Expected sections not found |
| `detectedSkills` | [String] | Technical skills detected |
| `detectedKeywords` | [String] | Keywords found |
| `missingKeywords` | [String] | Expected keywords not found |
| `improvementSuggestions` | [String] | Actionable suggestions |
| `wordCount` | Number | Resume word count |
| `bulletPointCount` | Number | Bullet point count |
| `scoreExplanations` | [Explanation] | `{ dimension, score, reason, suggestions[] }` |
| `interpretation` | Object | `{ label, description }` |

**Index:** `{ userId, createdAt: -1 }`

### Entity Relationships

```
User ──1:1──► CareerProfile
User ──1:N──► UserSkill ──N:1──► Skill
User ──1:N──► ResumeEvaluation
JobRole ──────► requiredSkills[] ──► Skill
CareerProfile ──► targetRoleId ──► JobRole
CareerProfile ──► roadmap[] ──► phases[] ──► milestones[]
```

---

## Job Readiness Scoring Formula

All scoring is **deterministic** — same inputs always produce the same outputs.

```
Readiness Score = (Skill Coverage × 0.60)
               + (Project Relevance × 0.20)
               + (Experience Weight × 0.10)
               + (Resume Quality    × 0.10)
```

| Factor | Weight | Calculation |
|--------|--------|-------------|
| **Skill Coverage** | 60% | Weighted ratio of `verifiedLevel / requiredLevel` across all required skills. Skills with higher `importance` contribute more. Importance weights: core=3, secondary=2, nice-to-have=1. |
| **Project Relevance** | 20% | Tiered: 0→20, 1→40, 2→60, 3→75, 4+→90 |
| **Experience Weight** | 10% | Tiered: 0→20, 1→40, 2→60, 3→75, 4+→90 |
| **Resume Quality** | 10% | Uses `resumeQualityComposite` (0-100) if available from resume evaluation; otherwise normalizes self-reported score (1-10) to 0-100 |

### Score Interpretation

| Score Range | Level | Meaning |
|-------------|-------|---------|
| 85–100 | Job Ready | Apply with confidence |
| 70–84 | Advanced | Close to ready, minor gaps |
| 50–69 | Intermediate | Solid foundation, actionable gaps |
| 30–49 | Developing | Early stage, clear path forward |
| 0–29 | Beginner | Starting out, follow roadmap phases |

---

## Roadmap Generation

A 4-phase learning roadmap is generated based on identified skill gaps:

| Phase | Name | Timeline | Content |
|-------|------|----------|---------|
| 1 | Foundation | Weeks 1–4 | Critical skill gaps |
| 2 | Core Skills | Weeks 5–12 | High-priority gaps |
| 3 | Advanced | Weeks 13–20 | Medium-priority gaps + projects |
| 4 | Job Ready | Weeks 21–26 | Portfolio polish, interviews, networking |

### Adaptive Pacing

Timeline adjusts based on experience: 0 years → 26 weeks, 1–2 years → 22 weeks, 3+ years → 18 weeks.

### Phase State Machine

```
locked ──► active ──► completed
  ▲                       │ (if any milestone uncompleted)
  │          ◄────────────┘
  │        active
  └── (unlocked when previous phase completes)
```

- Phase 1 always starts as `active`
- Phase becomes `completed` when ALL milestones are completed
- Completing a phase unlocks the next
- Uncompleting any milestone reverts phase to `active`
- Progress state is preserved across roadmap regeneration

---

## Skill Verification Logic

| Overall Test Score | Verified Level |
|--------------------|---------------|
| ≥ 80% | Same as claimed level |
| ≥ 60% | One level below claimed |
| < 60% | Beginner |

---

## Skill Confidence Scoring

| Evidence | Confidence |
|----------|-----------|
| Verified via test | 90 |
| Resume mentioned + claimed | 60 |
| Claimed only | 40 |
| Resume mentioned only (auto-created) | 30 |

---

## Resume Evaluation Dimensions

7 scoring dimensions, each 0–100:

1. **ATS Score** — ATS-friendly formatting and headers
2. **Section Score** — Presence of standard sections (contact, experience, education, skills, projects)
3. **Skill Match Score** — Technical keyword coverage
4. **Experience Score** — Experience description quality
5. **Impact Score** — Quantifiable achievements and metrics
6. **Project Score** — Project description quality
7. **Consistency Score** — Formatting consistency

Issues are categorized by severity: `critical` · `warning` · `info`

---

## Security

| Control | Implementation |
|---------|----------------|
| **Authentication** | JWT with 7-day expiry, bcrypt cost factor 12 |
| **Authorization** | `auth` middleware on all routes except register/login |
| **Input Validation** | Zod `.strict()` on all mutating endpoints |
| **Rate Limiting** | 300 req/15min general, 30 req/15min auth, 10 req/hour resume evaluation (per user) |
| **Headers** | Helmet (CSP, HSTS, X-Frame-Options, etc.) |
| **CORS** | Whitelist: localhost:3000, 3001, 3002 |
| **Data Isolation** | All queries filter by `req.user.id` |
| **Numeric Safety** | Clamping, fallbacks, Zod `.int().min().max()` |
| **Payload Limits** | `express.json({ limit: '1mb' })`, Multer 5MB file limit |
| **File Upload** | PDF-only filter via Multer, memory storage |
| **Password Security** | Never returned in any API response |

---

## Testing

- **Framework:** Vitest with MongoDB Memory Server for isolated in-memory databases
- **HTTP Testing:** Supertest for end-to-end API tests
- **Coverage:** ~142 test cases across 6 test files

| Suite | Scope |
|-------|-------|
| `scoring.test.js` | 54 unit tests — skill coverage, project relevance, experience weight, resume quality, readiness score, skill gap identification |
| `roadmap.test.js` | Phase structure, milestones, timeline, phase assignment for various gap scenarios |
| `career.test.js` | Profile CRUD, roadmap generation, readiness computation, milestone toggling, full user flow E2E |
| `auth.test.js` | Registration, login, token validation, duplicate rejection, input validation |
| `skills.test.js` | Skill listing, declaration, re-declaration, user skill retrieval |
| `gap-analysis.test.js` | Role listing, gap computation, edge cases |

---

## License

This project was developed as a final-year academic project.
