# Career Intelligence interface

The homepage defaults to students. Recruiters can select their view, explore fictional evidence, and start registration with their intent preserved through sign-in. The URL only changes the next screen. The API continues to enforce verified roles. Interview material stays outside public previews.

## Design system

Use the shared brand and theme controls from frontend/src/Experience.jsx. The root variables in index.css define ink, accent, paper, surface, wash, border and muted text. Inter is served locally. Support the system setting, light and dark modes, keyboard focus and reduced motion. The student's roadmap percentage tracks completed milestones. The sample ring counts requirements with a code match. Neither is a hiring probability.

## Measurement and privacy

The admin summary counts events in the existing recent activity window, up to 100 actions. It includes repeated views and saves. It does not measure unique users or conversion. Homepage milestones emit local browser events named ci:milestone with a fixed action name. No external analytics client, session recorder or additional tracking cookie is installed. The events respect Global Privacy Control and Do Not Track. Keep names, emails, job descriptions, résumé data, repository details and interview material out of any future analytics integration.

## Verification

Install dependencies with npm ci --prefix frontend. Run npm run build at the root. With Vite at localhost:5173, Python Playwright and Chromium installed, run python tests/experience.py. The test exercises mobile and desktop previews, themes, the recruiter registration path, and comparison with a synthetic workspace. It runs axe-core locally against rendered pages. Automated checks cover only the tested states. Include keyboard, zoom, contrast and assistive technology review in release testing.

Run tests/journey.py and tests/readiness.py with a disposable local API and database. Follow docs/hiring.md for tests/hiring.py. Never point browser journeys at real user data.
