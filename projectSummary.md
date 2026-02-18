# Career Intelligence Platform — Project Summary

## 1. Project Overview

**Project Name:** Career Intelligence Platform (CareerPath)

A full-stack web application consisting of **three independent React micro-frontends** backed by a **single shared Express API server** and a **unified MongoDB database**. The platform helps users evaluate their resumes, declare and verify skills through structured assessments, identify gaps against target job roles, receive deterministic job-readiness scores, and follow personalized learning roadmaps with milestone tracking.

**Core Problem:** Job seekers and career changers lack a structured, quantifiable way to understand how close they are to qualifying for a specific role and what steps to take next. This platform replaces guesswork with deterministic scoring and actionable learning plans.

**Target Users:** Final-year students, early-career developers, and career changers preparing for specific tech roles.

---

## 2. System Architecture

### 2.1 High-Level Architecture

The system follows a **micro-frontend architecture** with a centralized backend:

| Component | Technology | Port | Directory |
|-----------|-----------|------|-----------|
| Skill Analysis App | React 19, Vite 6, React Router 7 | 3000 | `resume-to-job-gap-analyzer/client/` |
| Career Roadmap App | React 19, Vite 6, React Router 7, Recharts | 3001 | `Career/career-roadmap-app/` |
| Resume Evaluation App | React 19, Vite 6, React Router 7 | 3002 | `resume-evaluation/` |
| Shared Backend | Node.js, Express 4, Mongoose | 5000 | `resume-to-job-gap-analyzer/server/` |
| Database | MongoDB | 27017 | Single `career-intelligence` database |

### 2.2 Architectural Principles

| Principle | Implementation |
|-----------|----------------|
| Single backend | One Express server on port 5000 serves all three frontends |
| Single database | One MongoDB instance with unified CareerProfile document |
| Shared JWT | All three apps read/write the same `localStorage` token key |
| Backend-only scoring | All score computation lives in `services/`. Frontends are display-only |
| Deterministic logic | Same inputs → same outputs. No randomness, no external LLM calls |
| No duplicate auth | Each frontend has identical `AuthContext.jsx` + `useAuth.js` reading the same token |

### 2.3 Deterministic Logic vs AI Explanation Layer

A critical architectural boundary separates computation from presentation:

- **Deterministic layer:** All scoring (readiness, skill coverage, gap identification) is purely algorithmic. `scoringService.js` uses fixed formulas and lookup tables. No randomness, no external API calls, no machine learning.
- **AI explanation layer:** `aiService.js` generates human-readable insights by interpolating computed data into pre-defined sentence templates. This produces natural-language feedback without any LLM API calls.

### 2.4 Cross-App Communication

- Both proxy-based communication and shared data layer via MongoDB
- JWT tokens stored in `localStorage` are shared across all three apps
- Sidebar navigation links use same-tab navigation (`<a href="...">`) for unified platform feel
- Skill Analysis → Career Roadmap via `POST /api/skill-analysis`
- Resume Evaluation → Career Profile via `POST /api/resume-evaluation/evaluate`
- Career Roadmap reads from `GET /api/career/*` endpoints

---

## 3. Complete Folder Structure

```
App/
├── README.md
├── projectSummary.md
│
├── resume-to-job-gap-analyzer/              # Skill Analysis App + Shared Backend
│   ├── package.json                         # Root monorepo scripts (concurrently)
│   │
│   ├── client/                              # Skill Analysis React App (port 3000)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   └── router.jsx               # Data router with lazy loading + error boundary
│   │   │   ├── components/
│   │   │   │   ├── ErrorBoundary.jsx         # Route-level error handling
│   │   │   │   ├── LoadingScreen.jsx         # Loading spinner component
│   │   │   │   ├── OnboardingModal.jsx       # First-time user onboarding
│   │   │   │   └── Sidebar.jsx               # Navigation sidebar with cross-app links
│   │   │   ├── context/
│   │   │   │   └── AuthContext.jsx           # Auth provider with JWT management
│   │   │   ├── hooks/
│   │   │   │   └── useAuth.js                # Auth hook (re-export from context)
│   │   │   ├── layouts/
│   │   │   │   └── ProtectedLayout.jsx       # Auth guard wrapper for protected routes
│   │   │   ├── pages/
│   │   │   │   ├── LandingPage.jsx           # Public landing page (no auth required)
│   │   │   │   ├── Dashboard.jsx             # Main dashboard with skill overview
│   │   │   │   ├── SkillAssessment.jsx       # Skill declaration + catalog browser
│   │   │   │   ├── TestPage.jsx              # Skill test taking interface
│   │   │   │   ├── ResultPage.jsx            # Test results with topic breakdown
│   │   │   │   ├── Profile.jsx               # User profile management
│   │   │   │   ├── Login.jsx                 # Login page
│   │   │   │   ├── Register.jsx              # Registration page
│   │   │   │   └── NotFound.jsx              # 404 catch-all page
│   │   │   ├── services/
│   │   │   │   ├── api.js                    # Axios instance with JWT interceptor
│   │   │   │   └── auth.js                   # Auth helper functions (login, register, logout)
│   │   │   ├── utils/
│   │   │   │   └── helpers.js                # Shared utility functions
│   │   │   ├── App.css                       # Global styles (dark theme)
│   │   │   └── main.jsx                      # Entry point
│   │   ├── index.html
│   │   ├── package.json                      # React 19, React Router 7, Axios, Lucide React
│   │   └── vite.config.js                    # Vite config with /api proxy to :5000
│   │
│   └── server/                              # Shared Backend (port 5000)
│       ├── src/
│       │   ├── config/
│       │   │   └── db.js                     # MongoDB connection (mongoose.connect)
│       │   ├── controllers/
│       │   │   ├── authController.js          # register, login, me, updateProfile
│       │   │   ├── skillController.js         # getAllSkills, declareSkill, getUserSkills
│       │   │   ├── testController.js          # getTest, submitTest
│       │   │   ├── gapController.js           # getJobRoles, analyzeGap
│       │   │   ├── careerController.js        # upsertProfile, getProfile, getRoadmap, getReadiness, updateProgress, getProgress
│       │   │   ├── skillAnalysisController.js # submitSkillAnalysis (cross-app bridge)
│       │   │   └── resumeEvalController.js    # evaluate, getLatest, getHistory, getById
│       │   ├── data/
│       │   │   └── learningResources.js       # Learning resource templates for roadmap
│       │   ├── middlewares/
│       │   │   ├── auth.js                    # JWT verification middleware
│       │   │   ├── asyncHandler.js            # Async error wrapper for route handlers
│       │   │   ├── errorHandler.js            # Centralized error handler (JSON parse, Zod, Multer, app errors, 500)
│       │   │   ├── rateLimit.js               # Rate limiters (apiLimiter: 300/15min, authLimiter: 30/15min, resumeEvalLimiter: 10/hour per user)
│       │   │   └── validate.js                # Zod validation middleware factory
│       │   ├── models/
│       │   │   ├── User.js                    # User schema
│       │   │   ├── Skill.js                   # Skill catalog schema
│       │   │   ├── UserSkill.js               # User's declared/verified skills
│       │   │   ├── Question.js                # Test questions (4 options, 1 correct)
│       │   │   ├── JobRole.js                 # Job roles with required skills
│       │   │   ├── CareerProfile.js           # Unified career profile (scores, roadmap, progress)
│       │   │   └── ResumeEvaluation.js        # Resume evaluation history
│       │   ├── routes/
│       │   │   ├── auth.js                    # POST register, POST login, GET me, PUT profile
│       │   │   ├── skills.js                  # GET /, POST /declare, GET /user
│       │   │   ├── tests.js                   # GET /:skillId, POST /submit
│       │   │   ├── gapAnalysis.js             # GET /roles, GET /:jobRoleId
│       │   │   ├── career.js                  # POST /profile, GET /profile, GET /roadmap, GET /readiness, POST /progress, GET /progress
│       │   │   ├── skillAnalysis.js           # POST / (bridge endpoint)
│       │   │   └── resumeEvaluation.js        # POST /evaluate (with multer), GET /latest, GET /history, GET /:id
│       │   ├── services/
│       │   │   ├── scoringService.js           # Deterministic scoring functions (coverage, relevance, experience, resume, readiness, gaps)
│       │   │   ├── roadmapService.js           # 4-phase roadmap generation with adaptive pacing
│       │   │   ├── aiService.js                # Template-based natural-language insight generation
│       │   │   ├── skillAnalysisService.js     # Processes skill analysis bridge data
│       │   │   ├── resumeEvalService.js        # 7-dimension resume evaluation engine (with MongoDB transactions)
│       │   │   └── careerComputationService.js # Centralized: recomputeCareerProfile, preserveRoadmapProgress, buildUserSkillMap, getResumeQuality100, computeSkillConfidence
│       │   ├── validators/
│       │   │   ├── authSchemas.js              # Zod: email format, password ≥ 8 chars
│       │   │   ├── skillSchemas.js             # Zod: skill declaration, test submission, skill analysis bridge
│       │   │   ├── careerSchemas.js            # Zod: profile upsert (.strict()), progress update (index-based)
│       │   │   └── resumeEvalSchemas.js        # Zod: resume text (min 50, max 50000 chars)
│       │   ├── app.js                          # Express app factory (middleware stack + route mounting)
│       │   └── server.js                       # Entry point (env validation, DB connect, listen)
│       ├── seed/
│       │   └── seed.js                         # Database seeder (11 skills, 150 questions/skill, 5 job roles)
│       ├── tests/
│       │   ├── setup.js                        # MongoDB Memory Server setup/teardown
│       │   ├── auth.test.js                    # Auth endpoint tests
│       │   ├── skills.test.js                  # Skills endpoint tests
│       │   ├── gap-analysis.test.js            # Gap analysis endpoint tests
│       │   ├── scoring.test.js                 # 54 unit tests for scoring functions
│       │   ├── roadmap.test.js                 # Roadmap generation tests
│       │   └── career.test.js                  # Career endpoints + full E2E flow test
│       ├── .env.example                        # PORT, MONGO_URI, JWT_SECRET, CORS_ORIGIN
│       ├── package.json                        # Express, Mongoose, JWT, bcrypt, Zod, Multer, pdf-parse, Vitest
│       └── vitest.config.js                    # Test config with 30s timeout
│
├── Career/
│   └── career-roadmap-app/                  # Career Roadmap React App (port 3001)
│       ├── src/
│       │   ├── api/
│       │   │   └── careerApi.js              # API functions: createCareerProfile, getCareerProfile, getRoadmap, getReadiness, updateProgress, getProgress, getJobRoles, getUserSkills
│       │   ├── components/
│       │   │   ├── dashboard/
│       │   │   │   ├── CareerGoalCard.jsx     # Target role display + next-step guidance
│       │   │   │   ├── ProgressChart.jsx      # Visual progress chart (Recharts)
│       │   │   │   ├── QuickStats.jsx         # Summary statistics cards
│       │   │   │   ├── ReadinessGauge.jsx     # Circular readiness score gauge
│       │   │   │   └── SkillGapSummary.jsx    # Top skill gaps overview
│       │   │   ├── layout/
│       │   │   │   ├── Sidebar.jsx            # Navigation sidebar with cross-app links
│       │   │   │   └── TopHeader.jsx          # Top header bar
│       │   │   ├── profile/
│       │   │   │   ├── ProfileSetup.jsx       # Career profile form
│       │   │   │   └── RoleSelector.jsx       # Target role dropdown selector
│       │   │   ├── progress/
│       │   │   │   ├── AchievementBadge.jsx   # Achievement badge display
│       │   │   │   ├── ProgressHistory.jsx    # Timestamped progress log
│       │   │   │   └── ProgressTracker.jsx    # Phase/milestone progress view
│       │   │   ├── readiness/
│       │   │   │   ├── ActionItems.jsx        # Recommended next actions
│       │   │   │   ├── ReadinessBreakdown.jsx # Per-factor score breakdown
│       │   │   │   ├── ScoreExplanation.jsx   # AI-generated score explanation
│       │   │   │   └── SkillComparisonChart.jsx # Required vs current skill chart
│       │   │   └── roadmap/
│       │   │       ├── RoadmapTimeline.jsx    # Full roadmap timeline view
│       │   │       ├── PhaseCard.jsx          # Individual phase card
│       │   │       └── MilestoneItem.jsx      # Toggleable milestone item
│       │   ├── context/
│       │   │   └── AuthContext.jsx            # Auth provider (shared pattern)
│       │   ├── hooks/
│       │   │   └── useAuth.js                 # Auth hook
│       │   ├── layouts/
│       │   │   └── ProtectedLayout.jsx        # Auth guard
│       │   ├── pages/
│       │   │   ├── LandingPage.jsx            # Public landing page
│       │   │   ├── DashboardPage.jsx          # Main dashboard with readiness gauge, progress chart, next-step card
│       │   │   ├── RoadmapPage.jsx            # Full roadmap visualization
│       │   │   ├── ReadinessPage.jsx          # Detailed readiness breakdown
│       │   │   ├── ProgressPage.jsx           # Progress history and achievements
│       │   │   ├── ProfilePage.jsx            # Career profile management
│       │   │   ├── Login.jsx                  # Login page
│       │   │   ├── Register.jsx               # Registration page
│       │   │   └── NotFound.jsx               # 404 catch-all page
│       │   ├── services/
│       │   │   ├── api.js                     # Axios instance with JWT interceptor
│       │   │   └── auth.js                    # Auth helpers
│       │   ├── utils/
│       │   │   └── helpers.js                 # Utility functions
│       │   ├── App.css                        # Styles
│       │   ├── App.jsx                        # Router setup with lazy loading
│       │   └── main.jsx                       # Entry point
│       ├── index.html
│       ├── package.json                       # React 19, React Router 7, Recharts, Axios, Lucide React
│       └── vite.config.js                     # Vite config with /api proxy to :5000
│
└── resume-evaluation/                       # Resume Evaluation React App (port 3002)
    ├── src/
    │   ├── components/
    │   │   ├── ScoreGauge.jsx                # Circular score gauge component
    │   │   ├── ScoreBreakdown.jsx            # 7-dimension score breakdown display
    │   │   ├── IssuesList.jsx                # Issues list with severity indicators
    │   │   ├── Sidebar.jsx                   # Navigation sidebar with cross-app links
    │   │   └── TopHeader.jsx                 # Top header bar
    │   ├── context/
    │   │   └── AuthContext.jsx               # Auth provider (shared pattern)
    │   ├── hooks/
    │   │   └── useAuth.js                    # Auth hook
    │   ├── layouts/
    │   │   └── ProtectedLayout.jsx           # Auth guard
    │   ├── pages/
    │   │   ├── LandingPage.jsx               # Public landing page with mock score preview
    │   │   ├── EvaluatePage.jsx              # Resume upload/paste interface (semi-public)
    │   │   ├── DashboardPage.jsx             # Results dashboard with contextual next-step CTA
    │   │   ├── HistoryPage.jsx               # Evaluation history timeline
    │   │   ├── Login.jsx                     # Login page
    │   │   ├── Register.jsx                  # Registration page
    │   │   └── NotFound.jsx                  # 404 catch-all page
    │   ├── services/
    │   │   ├── api.js                        # Axios instance with JWT interceptor
    │   │   └── auth.js                       # Auth helpers
    │   ├── utils/
    │   │   └── helpers.js                    # Utility functions
    │   ├── App.css                           # Styles
    │   ├── App.jsx                           # Router setup with lazy loading
    │   └── main.jsx                          # Entry point
    ├── index.html
    ├── package.json                          # React 19, React Router 7, Axios, Lucide React
    └── vite.config.js                        # Vite config with /api proxy to :5000
```

---

## 4. Frontend Applications

### 4.1 Skill Analysis App (Port 3000)

**Purpose:** Skill declaration, structured skill testing & verification, gap analysis against job roles.

**Routes:**

| Path | Component | Auth | Description |
|------|-----------|------|-------------|
| `/` | LandingPage | No | Public landing with feature descriptions and sign-in CTA |
| `/login` | Login | No | Login form |
| `/register` | Register | No | Registration form |
| `/dashboard` | Dashboard | Yes | Skill overview, declared/verified skills, gap analysis links |
| `/skills` | SkillAssessment | Yes | Browse skill catalog, declare skills with self-assessed level |
| `/test/:skillId` | TestPage | Yes | Take multiple-choice skill test |
| `/results` | ResultPage | Yes | View verified level and per-topic score breakdown |
| `/profile` | Profile | Yes | User profile management |
| `*` | NotFound | No | 404 catch-all |

**User Flow:**

```
Landing → Register/Login → Dashboard → Declare Skills → Take Skill Tests → View Results → Run Gap Analysis
```

**Key Components:**
- `ErrorBoundary.jsx` — Route-level error boundary via `errorElement`
- `LoadingScreen.jsx` — Full-screen loading spinner
- `OnboardingModal.jsx` — First-time user guidance
- `Sidebar.jsx` — Navigation with cross-app links to Career Roadmap (3001) and Resume Evaluation (3002)

---

### 4.2 Career Roadmap App (Port 3001)

**Purpose:** Career goal selection, personalized roadmap visualization, readiness scoring, milestone-based progress tracking.

**Routes:**

| Path | Component | Auth | Description |
|------|-----------|------|-------------|
| `/` | LandingPage | No | Public landing with readiness gauge preview and feature list |
| `/login` | Login | No | Login form |
| `/register` | Register | No | Registration form |
| `/dashboard` | DashboardPage | Yes | Readiness gauge, progress chart, skill gaps, next-step guidance card |
| `/roadmap` | RoadmapPage | Yes | Full 4-phase roadmap timeline with toggleable milestones |
| `/readiness` | ReadinessPage | Yes | Detailed readiness breakdown with per-factor scores and AI explanations |
| `/progress` | ProgressPage | Yes | Progress history log with achievements |
| `/profile` | ProfilePage | Yes | Career profile setup (target role, experience, projects, resume quality) |
| `*` | NotFound | No | 404 catch-all |

**User Flow:**

```
Landing → Register/Login → Set Target Role (Profile) → View Dashboard → Follow Roadmap → Track Milestones → Monitor Readiness
```

**Key Components (by category):**

**Dashboard:**
- `CareerGoalCard.jsx` — Shows target role + actionable next-step guidance
- `ReadinessGauge.jsx` — Circular gauge showing readiness score
- `ProgressChart.jsx` — Line/bar chart showing progress over time (Recharts)
- `QuickStats.jsx` — Summary cards (completion %, phase, score)
- `SkillGapSummary.jsx` — Top skill gaps with priority indicators

**Roadmap:**
- `RoadmapTimeline.jsx` — Full timeline visualization of all 4 phases
- `PhaseCard.jsx` — Individual phase with status, duration, skills, milestones
- `MilestoneItem.jsx` — Toggleable milestone checkbox with completion API call

**Readiness:**
- `ReadinessBreakdown.jsx` — Per-factor score breakdown (skill coverage, projects, experience, resume)
- `SkillComparisonChart.jsx` — Required vs current skill levels chart
- `ScoreExplanation.jsx` — Template-based AI explanation of score
- `ActionItems.jsx` — Prioritized improvement recommendations

**Progress:**
- `ProgressTracker.jsx` — Phase/milestone progress overview
- `ProgressHistory.jsx` — Timestamped log of all milestone toggles
- `AchievementBadge.jsx` — Achievement indicators

**Profile:**
- `ProfileSetup.jsx` — Career profile form (years experience, project count, resume quality)
- `RoleSelector.jsx` — Target role dropdown populated from `GET /api/gap-analysis/roles`

**Layout:**
- `Sidebar.jsx` — Navigation with cross-app links
- `TopHeader.jsx` — Top bar with user info

---

### 4.3 Resume Evaluation App (Port 3002)

**Purpose:** Resume upload (PDF) or text paste, 7-dimension deterministic scoring, ATS compatibility feedback, issue detection with suggestions.

**Routes:**

| Path | Component | Auth | Description |
|------|-----------|------|-------------|
| `/` | LandingPage | No | Public landing with mock score preview and feature descriptions |
| `/evaluate` | EvaluatePage | No* | Resume upload/paste interface (*shows sign-in prompt for unauthenticated users) |
| `/login` | Login | No | Login form |
| `/register` | Register | No | Registration form |
| `/dashboard` | DashboardPage | Yes | Latest evaluation results with contextual next-step CTA |
| `/history` | HistoryPage | Yes | Evaluation history timeline |
| `*` | NotFound | No | 404 catch-all |

**User Flow:**

```
Landing → Evaluate (upload PDF or paste text) → Login/Register → View Dashboard → Review Scores → Check History → Follow Suggestions
```

**Key Components:**
- `ScoreGauge.jsx` — Circular gauge showing overall resume score
- `ScoreBreakdown.jsx` — 7-dimension breakdown (ATS, section, keyword, experience, impact, project, consistency)
- `IssuesList.jsx` — Issues with severity (critical/warning/info) and suggestions
- `Sidebar.jsx` — Navigation with cross-app links
- `TopHeader.jsx` — Top header bar

---

## 5. Backend Services

### 5.1 Scoring Service (`scoringService.js`)

Pure, deterministic functions with no external dependencies:

| Function | Purpose | Output |
|----------|---------|--------|
| `calculateSkillCoverage(userSkillMap, requiredSkills)` | Weighted ratio of current vs required skill levels | 0–100 |
| `calculateProjectRelevance(projectCount)` | Tiered score based on project count | 20/40/60/75/90 |
| `calculateExperienceWeight(yearsExperience)` | Tiered score based on years of experience | 20/40/60/75/90 |
| `calculateResumeQuality(resumeQualityScore)` | Normalizes self-reported 1–10 to 0–100 with clamping | 10–100 |
| `calculateReadinessScore(factors)` | Weighted formula: 60% skills + 20% projects + 10% experience + 10% resume | 0–100 + interpretation |
| `identifySkillGaps(userSkillMap, requiredSkills)` | Identifies unmet skills with priority levels | Array of gap objects |

**Importance Weights:** core=3, secondary=2, nice-to-have=1

**Level Values:** beginner=1, intermediate=2, advanced=3

**Gap Priority:** Level difference 1=medium, 2=high, 3=critical

### 5.2 Roadmap Service (`roadmapService.js`)

Generates a 4-phase learning roadmap from identified skill gaps:

- Accepts optional `{ totalWeeks }` parameter for adaptive pacing
- Assigns skills to phases based on gap priority (critical→Phase 1, high→Phase 2, medium→Phase 3)
- Fallback logic when certain priority levels are empty
- Phase 4 always includes portfolio, interview, and networking milestones
- All milestones start with `completed: false`
- No `_id` fields on generated milestones (these are added by Mongoose on save)

### 5.3 Career Computation Service (`careerComputationService.js`)

Centralized functions eliminating duplication across controllers:

| Function | Purpose |
|----------|---------|
| `getResumeQuality100(profile)` | Resolves resume quality: prefers `resumeQualityComposite`, falls back to normalized `resumeQualityScore` |
| `preserveRoadmapProgress(oldPhases, newPhases)` | Copies milestone completion state from old roadmap to new after regeneration |
| `buildUserSkillMap(userId)` | Loads UserSkills and builds a map for scoring functions |
| `recomputeCareerProfile({ userId, profile, jobRole, save })` | Full pipeline: scoring → roadmap → progress preservation → persist |
| `computeSkillConfidence(userSkill)` | Returns confidence tier based on verification evidence |

### 5.4 Resume Evaluation Service (`resumeEvalService.js`)

7-dimension deterministic resume evaluation engine:

1. **ATS Score** — Checks for ATS-friendly formatting, standard headers, parseable structure
2. **Section Score** — Validates presence of expected sections (contact, summary, experience, education, skills, projects)
3. **Skill Match Score** — Detects technical keywords and matches against role requirements
4. **Experience Score** — Evaluates experience description quality
5. **Impact Score** — Looks for quantifiable achievements and metrics
6. **Project Score** — Evaluates project descriptions
7. **Consistency Score** — Checks formatting consistency

**Additional outputs:** Issues with severity levels, detected/missing sections, detected/missing keywords, improvement suggestions, score explanations, interpretation label.

**Side effects on evaluation:**
- Creates `ResumeEvaluation` document and updates `CareerProfile` with resume scores **atomically** via MongoDB transaction (prevents partial writes)
- Triggers readiness score recomputation (within same transaction)
- Auto-creates `UserSkill` documents for detected skills (at `beginner` level, never downgrades existing) — idempotent, outside transaction
- Content hash deduplication — returns cached result if resume unchanged

### 5.5 AI Service (`aiService.js`)

Template-based natural-language generation (no LLM calls):

| Feature | Input | Output |
|---------|-------|--------|
| Roadmap Explanation | Career profile + target role | Natural language learning plan |
| Learning Advice | Skill gaps + verified levels | Prioritized study recommendations |
| Readiness Feedback | Score + breakdown | Actionable improvement suggestions with per-factor details |

Enhanced feedback for low scores (< 30 and 30-49 brackets) includes specific factor breakdowns and highest-priority gap identification.

### 5.6 Skill Analysis Service (`skillAnalysisService.js`)

Processes the cross-app bridge data from the Skill Analysis app:
- Upserts `UserSkill` documents based on submitted skills
- Triggers `recomputeCareerProfile` if a target role is set

---

## 6. Authentication & Authorization

### JWT-Based Auth Flow

1. User registers or logs in via `/api/auth/register` or `/api/auth/login`
2. Server returns a JWT token (signed with `JWT_SECRET`, 7-day expiry)
3. Frontend stores token in `localStorage`
4. All subsequent API requests include `Authorization: Bearer <token>` header
5. `auth` middleware verifies token and attaches `req.user.id`
6. Invalid/missing tokens return `401 Unauthorized`

### Password Security

- Passwords hashed with **bcrypt** (cost factor 12)
- Password hash never returned in any API response
- Minimum password length: 8 characters (Zod validation)

### Frontend Auth Pattern

Each app has identical auth infrastructure:
- `AuthContext.jsx` — React context provider managing user state, token storage, login/logout functions
- `useAuth.js` — Hook re-exporting auth context
- `ProtectedLayout.jsx` — Route wrapper that checks auth state and redirects to `/login` if unauthenticated
- `services/auth.js` — Helper functions for login, register, logout, token management
- `services/api.js` — Axios instance with JWT interceptor (attaches token to all requests)

### Route Protection

- **Backend:** All routes except `POST /api/auth/register` and `POST /api/auth/login` require valid JWT
- **Frontend — Protected routes:** Wrapped in `ProtectedLayout`; unauthenticated users are redirected to `/login`
- **Frontend — Public routes:** Wrapped in `PublicLayout`; **authenticated users are redirected to `/dashboard`** (prevents signed-in users from seeing landing, login, or register pages)
- **Frontend — 404 handling:** All three apps have a `*` catch-all route rendering `NotFound` page
- **Special case:** Resume Evaluation's `/evaluate` route is semi-public — renders for unauthenticated users but shows a sign-in prompt

---

## 7. Validation

### Zod Schema Validation

Every mutating API endpoint passes through Zod validation middleware:

| Schema | Validation Rules |
|--------|-----------------|
| **Auth Register** | Email format validation, password ≥ 8 characters |
| **Auth Login** | Email format, password string |
| **Skill Declaration** | Required `skillId` string, `claimedLevel` restricted to enum (`beginner`, `intermediate`, `advanced`) |
| **Test Submission** | Required `skillId`, answers array with integer values 0-3 |
| **Skill Analysis Bridge** | Skills object must be non-empty (`.refine()`), `resumeQuality` bounded 1-10 |
| **Career Profile Upsert** | `.strict()` mode rejects unknown fields. `yearsExperience` int 0-50, `projectCount` int 0-100, `resumeQualityScore` 1-10 optional |
| **Progress Update** | `phaseIndex` and `milestoneIndex` as non-negative integers (`.int().min(0)`), `completed` required boolean, `notes` optional string max 500 chars |
| **Resume Evaluation** | `resumeText` min 50, max 50000 chars. `.strict()` mode |

### NaN Prevention

1. Zod validation rejects non-numeric inputs at API boundary
2. `calculateResumeQuality` defaults falsy values (0, null, undefined, NaN) to 5
3. Clamping ensures values stay within valid ranges
4. `LEVEL_VALUE` defaults unknown levels to 0
5. `IMPORTANCE_WEIGHT` defaults unknown importance to 1
6. Division by zero prevented: `totalWeight` checked > 0 before division

---

## 8. Key User Flows

### 8.1 Complete Career Assessment Flow

```
1. Register account → JWT token stored in localStorage
2. Upload resume (Resume Evaluation App)
   → 7-dimension scoring
   → CareerProfile updated with resume scores
   → UserSkill documents auto-created for detected skills
   → Readiness score recomputed
3. Declare additional skills (Skill Analysis App)
   → UserSkill documents created/updated
4. Take skill verification tests
   → Verified levels assigned based on test score
   → Topic-level score breakdown stored
5. Run gap analysis against target role
   → Skill gaps identified with priority levels
6. Set target role (Career Roadmap App)
   → CareerProfile created/updated
   → 4-phase roadmap generated based on skill gaps
   → Readiness score computed
7. Follow roadmap
   → Toggle milestones as completed
   → Phase status auto-updates (locked → active → completed)
   → Completion percentage recalculated
   → Progress history appended
8. Monitor readiness
   → Score breakdown with per-factor analysis
   → AI-generated improvement suggestions
   → Readiness snapshots tracked over time
```

### 8.2 Resume Evaluation Flow

```
1. Visit /evaluate (can be unauthenticated)
2. Upload PDF or paste resume text
   → Client-side validation: PDF only, ≤ 5 MB
   → Server-side validation: Multer file filter + size limit with friendly error messages
3. Login/Register if not authenticated
4. Backend evaluates across 7 dimensions
5. Issues detected with severity (critical/warning/info) and suggestions
6. Scores stored atomically via MongoDB transaction:
   → ResumeEvaluation document created
   → CareerProfile updated with resume scores
   → Readiness recomputed (if target role set)
   → Transaction rolls back on any failure (no partial writes)
7. Detected skills auto-create UserSkill documents (beginner level, idempotent)
8. View results on dashboard with contextual next-step guidance
9. Re-evaluate to track improvement over time (content hash deduplication)
```

### 8.3 Milestone Toggle Flow (Index-Based)

```
POST /api/career/progress
{
  "phaseIndex": 0,
  "milestoneIndex": 2,
  "completed": true,
  "notes": "Completed React fundamentals course"
}

Backend:
1. Validate phaseIndex and milestoneIndex as non-negative integers within bounds
2. Set milestone.completed = true, milestone.completedAt = new Date()
3. Check if ALL milestones in phase are completed
   - If yes: phase.status = 'completed', next phase → 'active'
   - If no: phase.status = 'active'
4. Push progress history entry
5. Recalculate completionPercentage = completedMilestones / totalMilestones × 100
6. Update currentPhase to first 'active' phase index
7. Save and return updated roadmap
```

---

## 9. Critical Engineering Decisions

### Index-Based Milestone Addressing (Not ID-Based)

**Problem:** Roadmap generation produces plain JS objects without `_id`. Mongoose adds `_id` on save. Roadmap regeneration creates new `_id` values, breaking milestone references.

**Solution:** Use `phaseIndex` and `milestoneIndex` (zero-based integers) for addressing. Validated by Zod as non-negative integers.

### Centralized Career Computation

**Problem:** Scoring + roadmap + milestone preservation logic was copy-pasted across 3 files (careerController, skillAnalysisService, resumeEvalService).

**Solution:** Created `careerComputationService.js` with 4 centralized functions, removing ~150 lines of duplication.

### Progress Preservation Across Roadmap Regeneration

**Problem:** Profile updates (e.g., changing experience) regenerated the roadmap, losing milestone completion state.

**Solution:** `preserveRoadmapProgress()` copies `completed` and `completedAt` values from old milestones to new milestones (matched by index).

### Deterministic Scoring

**Decision:** All scoring is pure functions with no external dependencies, no randomness, no async operations. Every step is independently testable.

### Adaptive Roadmap Pacing

**Decision:** Timeline scales with experience (26 weeks for beginners, 18 weeks for 3+ years). Phase durations adjust proportionally.

### Resume → Skill Evidence Integration

**Decision:** Resume evaluation auto-creates `UserSkill` documents at `beginner` level for detected skills. Never downgrades existing skills. Adds `resumeMentioned` flag for tracking evidence source.

### Resume Evaluation Atomicity

**Problem:** `ResumeEvaluation.create` and `CareerProfile.findOneAndUpdate` were separate operations. A failure between them could leave the database in an inconsistent state (evaluation saved but profile not updated, or vice versa).

**Solution:** Both writes are wrapped in a MongoDB `session.withTransaction()`. On any failure, the entire transaction rolls back. `UserSkill` upserts remain outside the transaction since they are idempotent (`findOneAndUpdate` with `upsert: true`).

### Readiness Score Snapshot History

**Decision:** Scores are snapshotted on recompute (throttled: only if score changed by ≥2 points or last snapshot >24 hours old). Capped at 90 entries.

---

## 10. Error Handling

### Backend Error Pipeline

```
Route Handler → asyncHandler wrapper → catches rejected promises
                                     → forwards to error handler middleware
                                     ↓
Error Handler distinguishes:
  • JSON parse failures → 400 with structured message
  • Zod validation errors → 400 with issue details
  • Multer errors → 400 with friendly message (file too large, wrong file type)
  • Application errors → status from error object
  • Unhandled errors → 500 with generic message (full error logged server-side)
```

### Frontend Error Handling

- Skill Analysis App: Route-level `ErrorBoundary` via `errorElement` on root route
- All apps: API interceptors handle 401 with session expiry detection — shows "Your session has expired. Please sign in again." banner on login page instead of silent logout
- All apps: `*` catch-all route renders `NotFound` page for unknown URLs
- User-friendly error messages: consistent "We couldn't load your [resource]. Please check your connection and refresh the page." pattern across all pages
- No raw backend error messages exposed to users — all catch blocks use pre-defined friendly messages
- No `console.log` or `console.error` calls in production-facing page components

---

## 11. Testing Summary

### Test Infrastructure

- **Framework:** Vitest (v4.0.18) with global test functions
- **Database:** MongoDB Memory Server — isolated in-memory instances per test suite
- **HTTP Testing:** Supertest for full request/response cycles
- **Timeouts:** 30 seconds for tests and hooks
- **Isolation:** Database cleaned between tests to prevent cross-contamination

### Test Suites

| File | Tests | Coverage |
|------|-------|----------|
| `scoring.test.js` | 56 | `calculateSkillCoverage` (9), `calculateProjectRelevance` (7), `calculateExperienceWeight` (7), `calculateResumeQuality` (9), `calculateReadinessScore` (14), `identifySkillGaps` (8+) |
| `roadmap.test.js` | 28 | Phase structure, milestones, estimates, phase assignment for various gap scenarios |
| `career.test.js` | 38 | Profile CRUD, auto-calculation, roadmap structure, progress toggling, boundary validation, skill analysis bridge, full E2E flow |
| `auth.test.js` | 10 | Registration, login, token validation, duplicates, invalid input, unauthenticated access |
| `skills.test.js` | 8 | Listing, declaration, re-declaration, invalid input, user skills |
| `gap-analysis.test.js` | 6 | Role listing, gap computation, zero-skill readiness, invalid/non-existent roles |

### Full E2E Flow Test

The career test suite includes a dedicated "Full user flow" test:

1. Create profile with target role
2. Retrieve roadmap and verify 4-phase structure
3. Toggle first milestone → verify completion percentage increases
4. Verify progress persists via GET
5. Verify profile reflects updated progress
6. Complete all Phase 1 milestones → verify Phase 1 → completed, Phase 2 → active
7. Uncomplete a milestone → verify phase reverts to active

### Progress API Boundary Tests

- Out-of-bounds phase/milestone indices → 400
- Missing required fields → 400
- Negative indices → 400
- Non-integer indices (1.5, 0.7) → 400
- Missing profile → 404
- Profile without roadmap → 400

---

## 12. UX & Product Decisions

### Auth-Based Route Guarding

All three apps enforce auth-based redirects via layout wrappers:
- `PublicLayout` — redirects authenticated users to `/dashboard` (signed-in users never see landing, login, or register)
- `ProtectedLayout` — redirects unauthenticated users to `/login`
- Both layouts render a loading spinner during auth state resolution to prevent route flickering

### Value-First Landing Pages

All three apps have public landing pages at `/` accessible without authentication. Each explains the value proposition, lists features, shows how-it-works steps, and includes a CTA. Authenticated users are automatically redirected to `/dashboard`.

### Same-Tab Cross-App Navigation

Sidebar links between apps use same-tab navigation (`<a href="...">`), not `target="_blank"`. This creates a unified platform feel while maintaining separate deployability.

### Next-Step Guidance

- **Career Dashboard:** Shows first incomplete milestone in active phase with "Mark Complete" button
- **Resume Dashboard:** Contextual CTA based on score: < 50 → "Fix critical issues", 50-79 → "Improve weakest area: [dimension]", 80+ → "Analyze your skill gaps next"

### Semi-Public Evaluate Page

Resume Evaluation's `/evaluate` route renders for unauthenticated users (with sign-in prompt and a note that resume must be re-uploaded after login). This lets users experience the tool before committing to registration. File uploads are only accepted for authenticated users.

### Empty States

Every page that depends on data has an intentional empty state with explanation and a forward-moving CTA:

| Page | Empty Condition | CTA |
|------|----------------|-----|
| Resume Dashboard | No evaluations yet | "Evaluate My Resume" → `/evaluate` |
| Evaluation History | No evaluations | "Evaluate My Resume" → `/evaluate` |
| Career Dashboard | No target role set | "Set Up Your Career Profile" → `/profile` |
| Readiness Page | No readiness data | "Set Up Career Profile" → `/profile` |
| Roadmap Page | No roadmap generated | "Set Target Role" → `/profile` |
| Progress Page | No milestones completed | "View Your Roadmap" → `/roadmap` |
| Skill Analysis Dashboard | No skills declared | Onboarding modal + "Declare Skills" action card |
| Gap Analysis Results | No analysis run | "Run First Analysis" action card |

---

## 13. Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | 5000 | Backend server port |
| `MONGO_URI` | **Yes** | — | MongoDB connection string |
| `JWT_SECRET` | **Yes** | — | JWT signing secret |
| `CORS_ORIGIN` | No | `http://localhost:3000,http://localhost:3001,http://localhost:3002` | Allowed CORS origins (comma-separated) |

---

## 14. Dependencies

### Backend (`server/package.json`)

| Package | Purpose |
|---------|---------|
| express | HTTP framework |
| mongoose | MongoDB ODM |
| jsonwebtoken | JWT authentication |
| bcryptjs | Password hashing |
| zod | Input validation |
| helmet | Security headers |
| cors | Cross-origin resource sharing |
| express-rate-limit | Rate limiting |
| compression | Response compression |
| morgan | Request logging |
| multer | File upload handling (PDF) |
| pdf-parse | PDF text extraction |
| dotenv | Environment variable loading |

### Backend Dev Dependencies

| Package | Purpose |
|---------|---------|
| vitest | Test framework |
| supertest | HTTP assertion library |
| mongodb-memory-server | In-memory MongoDB for tests |
| nodemon | Development auto-restart |

### Frontend (all apps)

| Package | Purpose |
|---------|---------|
| react | UI framework (v19) |
| react-dom | DOM rendering |
| react-router-dom | Client-side routing (v7, data router) |
| axios | HTTP client with interceptors |
| lucide-react | Icon library |
| recharts | Charts (Career Roadmap app only) |

### Frontend Dev Dependencies

| Package | Purpose |
|---------|---------|
| vite | Build tool and dev server (v6) |
| @vitejs/plugin-react | React support for Vite |

### Root (`resume-to-job-gap-analyzer/package.json`)

| Package | Purpose |
|---------|---------|
| concurrently | Run server + client simultaneously |
