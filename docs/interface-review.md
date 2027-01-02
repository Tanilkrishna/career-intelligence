# Career Intelligence interface review

This release covers the entire React route tree. It reuses the existing Express API, role checks, consent model and database. The examples in the offline tour are fictional fixtures. The tour contains no live forms, accounts or network dependencies.

## Coverage

| Route | User experience |
| --- | --- |
| / | Candidate landing, public navigation, project evidence demonstration |
| /recruiters | Interview illustration, hiring workflow, request access |
| /login | Sign-in, provider selection, expired and cancelled session states |
| /register | Profile collection and provider continuation |
| /jobs | Guest and candidate navigation, detailed and compact results, listing handoff |
| /research | Posting, employer and brief navigation, study progress |
| /privacy and /terms | Linked contents, responsive reading layout |
| /onboarding | Four-step goal setup with editable prior selections |
| /dashboard | Daily priorities, project scanner, evidence history, mentor and evaluation dialogs |
| /dashboard/tracker | Stage filters, due reminders, application list and board |
| /dashboard/gaps | Job comparison, live word and character counts |
| /dashboard/assessments | Résumé and quiz views with a combined view |
| /dashboard/readiness | Role settings, skill and milestone navigation |
| /dashboard/recommendations | Project search and difficulty filters |
| /dashboard/settings | Data controls and deletion actions |
| /access | Invitation review, sharing controls and recruiter access request |
| /career/:username | Profile summary, scores, skills, projects and unavailable state |
| /recruiter | Queue, position and applicant navigation, interview and private notes |
| /admin | Request verification, activity summary and audit log |
| Unmatched route | Recovery screen with safe destinations |
| Shared UI | Route titles, mobile dock, collapsible sidebar, workspace search, toasts, dialogs and rendering-error recovery |

## Reproduce the checks

Use the local build on port 3000 with Chromium, Python Playwright and frontend development dependencies installed. Run from the repository root.

```sh
npm run build
python3 tests/interface.py
python3 tests/interface_journeys.py
python3 tests/workspaces.py
python3 tests/routing.py
python3 tests/auth_recovery.py
UI_URL=http://localhost:3000 python3 tests/listings.py
UI_URL=http://localhost:3000 python3 tests/public_ui.py
python3 tests/plan_resume.py
```

The interface fixture checks the 20 named routes and fallback at 1440 and 375 pixels. It also checks Jobs and Research from inside the candidate account. Each check verifies the expected screen, horizontal fit and selected WCAG A/AA rules using axe-core. Set UI_ARTIFACTS to an output directory to collect screenshots. Use UI_SCHEME=dark and UI_WIDTHS=1280 for an additional dark pass.

Journeys use intercepted API responses for onboarding, applications, recruiter screens and authentication. The plan resume check runs posting-only analysis in the local service. These checks do not establish live OAuth success, production data availability, legal compliance, full assistive technology compatibility or user retention. CodeRabbit could not authenticate in the cloud environment. A real provider review, a keyboard and screen reader pass with representative users, and the existing deployment gates remain separate release tasks.
