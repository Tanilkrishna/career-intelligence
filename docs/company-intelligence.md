# Research a company before comparing evidence

Start at /research. No account or GitHub connection is required. Paste public posting text or a direct HTTPS job link from Greenhouse, Lever or Ashby. Check the employer, role and location. Select a company reference or use Posting only to skip employer lookups. Use the example to try a fictional vacancy with real public sources.

## Interpreting results

- Confirmed in the posting means the parser found the wording in the supplied text. It does not authenticate the vacancy. Check the original text for abbreviations, negation and minimum qualifications. Compensation comes from the listing when available.
- Observed records link to the source with the date field labeled where available. Check employer identity. A name match can be wrong. A repository language never becomes a mandatory skill. GitHub shows a sample of recently updated public projects. It cannot reveal private work, production usage or authorship.
- The company overview uses Wikipedia summaries with article links and CC BY-SA attribution. SEC results use the most recent available annual USD revenue and net income for matching filers, with one comparative period where available. Absent metrics do not imply zero. News and third-party excerpts are leads to check. They cannot establish workplace quality, a hiring probability or a financial rating.
- Suggested projects, practice questions and the weekly plan are inferences. The local MiniLM sentence encoder ranks practice scenarios and sampled project descriptions against the role. The report uses structured source records and authored practice templates. It does not generate unsourced company claims. When the model is missing the UI explicitly identifies keyword matching.
- Continue to Job Match to compare only the posting with your saved résumé report, practice results and optional GitHub evidence. Research data cannot add points or inferred requirements. Recompare after reviewing a résumé or scanning a repository. Clear posting discards dashboard context.

## Deployment

Use Node 24. In backend run npm ci and npm run model before npm start. The model script fetches pinned Xenova/all-MiniLM-L6-v2 assets from Hugging Face and verifies all four checksums. Keep backend/scratch/models in the runtime image. The files are excluded from Git. The runtime makes no model download or hosted model call. For CPU-only installations set ONNXRUNTIME_NODE_INSTALL_CUDA=skip before npm ci if needed. For a network requiring HTTPS_PROXY set NODE_USE_ENV_PROXY=1 before launching Node on a supported version.

Set RESEARCH_USER_AGENT to an application name and real contact address for SEC fair access. Configure BRAVE_SEARCH_API_KEY on the server only for extended web results. Without it the report uses recent headlines for workplace and hiring coverage. This limits availability, especially for smaller employers and non-US locations. Missing data is marked rather than estimated.

## Privacy and resilience

Job links are converted to fixed board API requests, with tracking parameters omitted. Arbitrary user URLs and redirects are disallowed. Job text is processed per request without database storage. Employer identifiers are sent to external research providers. Extended search can also include the entered role and location. Do not enter private personal information in these fields. Continuing to comparison explicitly transfers the posting in session storage with a 30-minute validity check. Job Match consumes the draft into dashboard memory. Explicit logout clears the transfer. Closing the tab clears the session.

External source requests have timeouts and size limits. Provider errors are isolated. Public results are cached in process with up to 300 entries and 32 concurrent distinct lookups. Public news and openings expire after six hours, workplace headlines after twelve hours, projects and SEC data after a day and summaries after seven days. Candidate data and full job text are never cache keys. Multiple server instances have independent caches and quotas. Observe provider terms and apply shared quotas before scaling.

## Verification

Run npm test in backend with ASSESSMENT_TEST_URI pointing to disposable MongoDB and npm run build in frontend. With the app running on localhost ports 5000 and 5173, run python tests/journey.py and python tests/company_journey.py. The company test uses Playwright and Chromium, creates temporary accounts, imports résumé and quiz evidence, requires the installed model and live access to Microsoft public sources, and scans Tanilkrishna/career-intelligence. Network availability and source changes can affect live tests.
