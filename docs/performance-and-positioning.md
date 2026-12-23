# Positioning and performance review

## Recommendation

Keep one customer-facing application. Use the [platform v2 computation service](https://github.com/Tanilkrishna/career-intelligence-platform/blob/b16862499bbea9a4335cd0046dee1d44de2796fb/resume-to-job-gap-analyzer/server/src/services/careerComputationService.js) as an engineering reference. It builds a skill lookup once and reuses it for scoring and gap analysis. The current app borrows this pattern while keeping its own evidence model. The [older scoring service](https://github.com/Tanilkrishna/career-intelligence-platform/blob/b16862499bbea9a4335cd0046dee1d44de2796fb/resume-to-job-gap-analyzer/server/src/services/scoringService.js) falls back to claimed levels for unverified skills. Importing that rule would blur the distinction between a claim and demonstrated work.

## Public positioning

| Source | Public emphasis | Implication for Career Intelligence |
| --- | --- | --- |
| [Jobscan](https://www.jobscan.co/) and [Teal](https://www.tealhq.com/tools/resume-builder) | Job-specific resume matching and optimization | Show how a keyword claim relates to project evidence. |
| [GitRoll](https://gitroll.io/) and [CodersRank](https://codersrank.io/) | Shareable developer profiles, GitHub activity and technical signals | Use a concrete code example in the first screen and acknowledge incomplete samples. |
| [Resume Matcher](https://www.resumematcher.fyi/) | Open-source resume tailoring for software engineers with a local option | Explain which data is processed locally. Only PDF extraction runs locally in this workflow. |
| [ProjectBridge](https://github.com/akuligowski9/project-bridge) | Repositories compared with job descriptions and project suggestions | Keep the promise specific to the evidence behind a match. |

These sources describe product positioning. They do not establish market size, search volume, conversion rates or uniqueness. No interviews or external outreach were performed.

## Awareness experiment using existing materials

Start with early-career JavaScript developers who already have a portfolio and one target posting. Use the same example report on the homepage and in the repository introduction. The revised page title follows [Google's guidance on descriptive title links](https://developers.google.com/search/docs/appearance/title-link).

Suggested post for a developer community that permits project demos

> My resume says Node.js. What could I show in an interview? Career Intelligence compares a job description with resume mentions, public code patterns and practice results. Here is an example where React has two signals and Node.js only appears in the resume. The next step is to find a specific contribution to discuss.

After publication, compare a post centered on the example with one centered on resume matching. Use separate tagged links and existing analytics where available. Compare completed job comparisons per unique visit, with account creation as a secondary measure. Keep channel and audience comparable. Traffic alone cannot establish demand. No campaign has been launched.

## Engineering decisions

The full dashboard reads user data once, batches skill metadata and shares the gap calculation. This follows [Mongoose guidance for read-only lean queries](https://mongoosejs.com/docs/tutorials/lean.html). The overview skips unused recommendation enrichment. The recommendations page still loads it when requested. The client cancels superseded dashboard requests and uses one response to refresh the score, gaps and projects. Resume review and Job Match now share aliases for supported role skills. Tests cover NodeJS, ReactJS, ExpressJS, Mongo and common English phrases.

## Local benchmark

Baseline dca0bc0. Node 24, local MongoDB, one synthetic account, six skill gaps, six project candidates and ten history entries. Five warmups followed by 50 measured calls per variant with rotating execution order. External AI enrichment was stubbed. Times cover the backend service call only. They exclude network, GitHub scans, browser rendering and production concurrency.

| Variant | MongoDB find commands | Median | 95th percentile |
| --- | ---: | ---: | ---: |
| Original full state | 35 | 28.87 ms | 58.12 ms |
| Revised full state | 8 | 9.17 ms | 25.03 ms |
| Revised overview | 6 | 6.42 ms | 15.04 ms |

Serialized full responses matched across all paired runs. The overview matched after excluding recommendations. Regression tests enforce the read budgets on a smaller fixture. The initial page requested three JavaScript assets totaling 95.38 KB gzip in the production build, down from 270.79 KB. Charts and PDF processing still require separate downloads when used. These results do not establish faster live GitHub scans or higher real-world matching accuracy.
