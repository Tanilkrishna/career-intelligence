# Evidence quality and validation

## What the score measures

The role score is a heuristic for a sample of accessible code against configured role requirements. It cannot establish authorship, seniority or a hiring probability. Compare scores only across similar scans under the same scoring rules. Existing history is preserved. Earlier entries may include checklist bonuses, so use a new scan as a baseline.

- Up to 600 points come from the weighted mean of progress toward mandatory skill targets, capped at each target. When no skills are mandatory the calculation uses all measurable configured targets.
- Up to 300 points come from the weighted mean of role skill scores out of 100. Missing samples contribute no evidence. Skills unrelated to the role cannot increase the average.
- Up to 100 points come from the existing engineering baseline for a profile scan. A single repository scan does not include that baseline. Momentum, task toggles and project submissions add no points.
- The role target uses the same adjustment as gap analysis. Beginner targets use 80% of the configured target and advanced targets use 120%, capped at 100. These are planning assumptions.
- The code-v3 score requires code usage before awarding any credit. It weights exact dependency presence at 20%, usage density at 30% and pattern depth at 50%. The practice quizzes remain separate. Two correct answers out of three can provide a practice signal in Job Match. That threshold has not been calibrated against human ratings.

## File-level regression check

The same source files were passed individually to the prior scanner at 51c3458 and the revised scanner using a local provider. The sample contains all route and model files under career-intelligence backend/src/modules and career-intelligence-platform b168624 resume-to-job-gap-analyzer/server/src/routes and src/models. Expected signals were checked by framework role and Router or Schema construction. No files were executed.

| Repository | Signal | Expected | Previous hits | Revised hits |
| --- | --- | ---: | ---: | ---: |
| Career Intelligence | Express | 5 | 5 | 5 |
| Career Intelligence | Mongoose | 9 | 9 | 9 |
| Platform | Express | 7 | 6 | 7 |
| Platform | Mongoose | 7 | 7 | 7 |

No cross-framework false positives were observed on these 28 files. This intentionally selected sample tests recognition of common implementation patterns. It bypasses production file sampling. It cannot measure overall accuracy on unfamiliar repositories. Imports through local wrappers, dynamically selected properties and unsupported syntax can still be missed. A code pattern can come from a template or a collaborator. Architecture keywords are still heuristic. Older React, Express and Mongoose pattern records require fresh analysis to count as code in Job Match.

## Independent review still needed

Recruit consenting developers with varied experience and stacks. Use anonymous case IDs and remove personal data from examples. Choose two representative job postings per participant. Keep a subset of developers entirely outside the tuning sample.

1. Before showing system results, ask two reviewers independently to label the posting's requirement priority and cite a relevant code location. Record unavailable or inaccessible evidence as unknown. Ask the author which work they did themselves.
2. Have reviewers separately rate the demonstrated skill using the same rubric. Use unknown for inadequate evidence, 1 for a basic working example, 2 for an integrated implementation with error handling or tests, and 3 for a justified design with tests and trade-offs. Preserve both labels and resolve disagreements in writing.
3. Reveal the old and revised recommendations in random order. Ask the developer to explain each recommendation and identify a feasible next action. Record whether they consider it relevant and why.
4. Compare incorrect positive claims, missed examples, priority errors and actionable recommendations on the same cases. Report raw counts, denominators and reviewer disagreement. Exclude unknown labels from proficiency estimates and report their count separately.
5. Only change thresholds using the tuning sample. Evaluate once on the held-out developers and report results by skill. A small pilot can reveal failure modes but cannot establish population-wide calibration.

No interviews or independent ratings have been collected. The accompanying CSV is an empty template.

## External repository sampling check

We passed pinned Git file lists and file text to the scanner locally, without executing third-party code. The first pass at 34a4374 tested 29 individual files across app entry points, models, routes and React components. We then supplied each entire tree to the normal eight-file sampler. The table tracks framework signals only.

| Public repository snapshot | Individual files | Original full-tree sample | Revised full-tree sample |
| --- | ---: | --- | --- |
| [MDN Local Library](https://github.com/mdn/express-locallibrary-tutorial/tree/c58e408e8634765f0e32e60dd85de9f3dd65063d) | 8 | Express, Mongoose | Express, Mongoose |
| [Node Express Boilerplate](https://github.com/hagopj13/node-express-boilerplate/tree/179ae84efec61b14206d0305d941daed6c6d07f9) | 11 | Express | Express, Mongoose |
| [React Movie](https://github.com/trananhtuat/react-movie/tree/62e310789f6347f253399b47f3dc74b6d1632624) | 10 | React hooks | React hooks |

The original boilerplate scan read six configuration files and skipped both model files. The revised sampler rotates across source areas and prioritizes explicit model and route filenames. All three scans stayed within eight file reads. The single-file outputs remained unchanged. Five of the ten React components had recognized hooks. Components without hooks illustrate why missing signals cannot establish lack of skill.

These repositories informed this fix. The second pass is a regression check on the same examples, not an independent estimate of general accuracy. Changing which files are selected can change scores without any underlying code changes.

## Incremental scan checks

Every scan refreshes GitHub metadata and file trees. The worker keeps up to 1,024 derived file results in memory, keyed by owner, repository, path, blob ID and analysis type. It retains pattern counts, proof locations and dependency names, without retaining source text or account scores in this cache. Unidentified blobs bypass caching. Restarting the worker clears the cache. Entries are local to one process.

Replaying the three pinned snapshots above with Git file IDs read eight source files and one manifest per repository on the first scan. Repeating the same samples used zero additional content reads. All three repository evidence objects matched the pre-change analyzer at da1fb37. These are local replay results. Metadata calls, real network latency and GitHub rate limits remain separate.

The MongoDB integration test uses simulated GitHub responses. A one-repository profile scan made four reads initially, two metadata reads when unchanged and three reads after a source replacement and manifest deletion. The last scan cleared the old React score. The app treats an absent score as unknown. An empty or unreadable sample fails before scoring. Older saved skills without a known scan target cannot be safely cleared automatically. A new positive scan records the target for future comparisons. A sample can still miss code outside its eight selected files.
