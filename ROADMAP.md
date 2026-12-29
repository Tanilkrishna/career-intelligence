# Career Intelligence development roadmap

Use [career-intelligence](https://github.com/Tanilkrishna/career-intelligence) for product decisions, issues, changes and releases. Keep career-intelligence-platform available for historical reference and rollback. Its release-readiness history is a parent of the integration merge.

## One student journey

1. Start at /research with a job description. Check the employer identity and sources before relying on company claims. GitHub is optional.
2. Compare the posting against résumé keywords, short practice results and sampled public code. Inspect the evidence behind each requirement.
3. Open /dashboard/readiness to select a role, declare skill levels, take topic tests and track milestones. Changing targets resets role-specific milestones and trend history.
4. Review the résumé again or rescan after improving a project. Compare results for the same target.

The React client and Express API share one account, skill catalog and MongoDB database. The readiness module lives under /api/v1/readiness. The main assessment service owns résumé parsing and review history. The single GitHub worker owns code evidence.

## Release priorities

- **Recruiter pilot** — use the [admin and recruiter guide](docs/hiring.md). Verify tenant assignment, consent and withdrawal on staging. Compare review time, clarity and candidate feedback before expanding.

- **P0 before production** — follow the [migration rehearsal](docs/consolidation.md). Reconcile every account conflict, confirm sign-in for users from each system, validate private data deletion and rehearse rollback. Keep writes frozen through acceptance.
- **P1 evidence quality** — measure false skill matches and missed requirements on representative postings. Check company namesakes, missing sources and sparse repositories. Audit generated questions for duplicates and misleading answers before treating scores as calibrated.
- **P2 maintenance** — track scan failures and latency, review dependency updates and consolidate release documentation after cutover. Keep one backlog and one test suite.

Job coverage uses the code and practice rules shown on the comparison page. Topic tests inform role readiness separately. Repository evidence only covers configured scoring targets. Role readiness includes self-reported inputs. None of these estimates predicts hiring probability. Keep private recruiter interviews separate from career scoring. Defer automated hiring decisions and additional scoring systems.
