# Career Intelligence market review

## Decision

Keep the developer job comparison as the core workflow. The combination of resume, repository and job analysis already exists. The most promising distinction to test is whether a developer can accurately explain why a particular requirement counted, identify weak evidence and correct a misleading result before applying.

## What already exists

| Public source | Advertised or documented overlap | Implication |
| --- | --- | --- |
| [ProjectBridge](https://github.com/akuligowski9/project-bridge) | Compares repositories with job descriptions and recommends projects. Offers a local workflow. | The question “What should I build next?” already has a direct competitor. |
| [Resume Score](https://github.com/muhammad-fiaz/resume-score) | PDF resume, GitHub profile, job matching, combined score and gaps. | Combining three sources alone is a weak distinction. |
| [PathReview](https://github.com/ascherj/pathreview) | Portfolio, resume and repository feedback including skill gaps. | Portfolio feedback is also an established approach. |
| [Jobscan](https://www.jobscan.co/) | Compares a resume to a job listing and reports a match rate. | Separate wording gaps from questions about practical experience. |
| [GitRoll](https://gitroll.io/) and [CodersRank](https://codersrank.io/) | GitHub analytics, developer profiles and activity-based signals. | Repository analysis alone does not distinguish the product. |
| [HackerRank](https://www.hackerrank.com/skills-verification) | Standardized technical certification tests. | Describe three-question checks as practice. Avoid presenting them as certifications. |

This is a targeted review of public pages and repository documentation. Open-source projects demonstrate overlap in design. Their documentation does not establish commercial traction. No paid products were tested, no customers interviewed and no market share inferred.

## What changed inside the existing workflow

A React match now depends on a recognized hook bound to React in the sampled file. Job match distinguishes code patterns, quiz performance, resume mentions and conflicting evidence. Older React pattern records need a rescan before they can count as code. A passing practice quiz alone can still count toward evidence coverage. It is labeled separately.

### Controlled comparison

The same mocked single-file repositories were passed through the previous scanner at 89b6b54 and the revised scanner. Cells show detected calls and depth tier, where 0 means no detected hook.

| Input | Previous | Revised |
| --- | --- | --- |
| One imported useState call | 2 / 3 | 1 / 1 |
| Comment containing useState | 2 / 3 | 0 / 0 |
| Imported useMemo called through an alias | 0 / 0 | 1 / 2 |
| Function parameter shadowing useState | 2 / 3 | 0 / 0 |

These examples demonstrate specific defects. They do not estimate population accuracy. The analyzer samples up to five repositories and eight eligible files per repository. It cannot establish who authored the code. Indirect imports can be missed. Express and Mongoose now use binding-aware syntax checks. See [validation notes](evidence-validation.md). Job parsing is limited to a fixed vocabulary and can misinterpret alternatives and complex negation.

## What to validate before expanding

Recruit ten early-career JavaScript developers. Ask each to bring two actual postings and projects they can discuss. Have two developers independently label required skills, optional skills and supporting code before reviewing the tool's output. Resolve disagreements and keep part of the set unseen while refining rules.

Compare old and revised reports on identical inputs. Track incorrect positive code claims, missed evidence, requirement priority errors and whether users can explain why a skill counted. Separate missing public work from demonstrated errors. Keep the revised approach only if incorrect claims fall without hiding substantial real work. This tests the proposed differentiation using the current workflow.
