# Career Intelligence interface

The homepage defaults to students. Recruiters can select their view, explore fictional evidence, and start registration with their intent preserved through sign-in. The URL only changes the next screen. The API continues to enforce verified roles. Interview material stays outside public previews.

## Design system

Use the shared brand and theme controls from frontend/src/Experience.jsx. The root variables in index.css define ink, accent, paper, surface, wash, border and muted text. Inter is served locally. Support the system setting, light and dark modes, keyboard focus and reduced motion. The student's roadmap percentage tracks completed milestones. The sample ring counts requirements with a code match. Neither is a hiring probability.

## Measurement and privacy

The admin summary counts events in the existing recent activity window, up to 100 actions. It includes repeated views and saves. It does not measure unique users or conversion. Homepage milestones emit local browser events named ci:milestone with a fixed action name. No external analytics client, session recorder or additional tracking cookie is installed. The events respect Global Privacy Control and Do Not Track. Keep names, emails, job descriptions, résumé data, repository details and interview material out of any future analytics integration.

## Verification

Install dependencies with npm ci --prefix frontend. Run npm run build at the root. With Vite at localhost:5173, Python Playwright and Chromium installed, run python tests/experience.py. The test exercises mobile and desktop previews, themes, the recruiter registration path, and comparison with a synthetic workspace. It runs axe-core locally against rendered pages. Automated checks cover only the tested states. Include keyboard, zoom, contrast and assistive technology review in release testing.

Run tests/journey.py and tests/readiness.py with a disposable local API and database. Follow docs/hiring.md for tests/hiring.py. Never point browser journeys at real user data.

## Refinement checks

The four career goals personalize the dashboard action. Learning follows the current roadmap, applying opens Job Match, career switching opens company research, and skill development opens role assessments. Choosing recruitment leads to an access request. It never changes account permissions. A role change can reset roadmap progress and requires confirmation.

On the student dashboard, the ring measures completed milestones. The expandable scan panel contains historical code evidence. Look at the file sample and scanner coverage before interpreting missing evidence. Project evidence only appears after a completed scan with supporting references.

The recruiter workspace supports email and repository search, consent filters, and sorting by activity, email or expiration. The interview guide shows one prompt at a time. Observations stay in memory while changing questions. Save the private report before leaving the page. Withdrawal removes the review and associated notes.

Run tests/goals.py against a disposable database to check the recruiting request route, applicant onboarding, persistence across login and mobile menu keyboard behavior. Run tests/hiring.py to exercise the private guide and withdrawal flow. Use tests/experience.py for the public examples and comparison table.

### Pilot before launch

With permission, use fictional projects to check whether each audience can identify the product purpose after five seconds, choose an entry point and complete a first task without coaching. Ask students to explain the roadmap percentage, applicants to locate the source of a skill match, and recruiters to distinguish unshared work from missing ability. Record completion, misunderstandings and time per task without retaining private interview content. Resolve recurring blockers before publishing.
