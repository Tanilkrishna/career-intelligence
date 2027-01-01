# Job search

Open /jobs from the landing page or dashboard. Search words across job titles, employers and listing metadata. Imported descriptions also participate in search. Filter by location or source, then follow the original listing to confirm availability and apply.

## Public feeds

GET /api/v1/intelligence/listings loads seven selected employer boards using [Greenhouse](https://docs.greenhouse.io/job-board.html), [Lever](https://github.com/lever/postings-api) and [Ashby](https://developers.ashbyhq.com/docs/public-job-posting-api). Successful responses are cached for 15 minutes per board. A failed board is flagged separately. Results rotate between employers and do not indicate relevance or endorsement. Coverage is limited to the configured boards.

To extend coverage, confirm permission and add a provider, employer name and board slug to backend/src/modules/intelligence/listings.js. Keep outbound hosts fixed. Verify the board count and original listing links before release.

## Personal listings

- For [Unstop](https://unstop.com/jobs), use the single listing form or paste permitted details and direct links into the [Excel template](../frontend/public/jobs-template.xlsx). No supported public feed was verified.
- [Teal's terms](https://www.tealhq.com/terms) restrict automated indexing. Export your own Job Tracker data from its menu. Use CSV or XLSX and rename columns if needed.
- Put Title, Company and URL in the first row as headers. Use direct HTTP or HTTPS links. Location, Source, Description, Job Type and Work Mode are optional. Convert older XLS files to XLSX. Use the first visible worksheet, up to 1,000 jobs and 3 MB per file.
- Review skipped rows and remove private notes before importing. The browser processes the file locally. Imported jobs stay in the current tab's session storage for that account or guest. Keep the original file for later sessions. Research can transfer selected details into the existing analysis flow.

## Verification

Run node --test backend/tests/listings.test.js and build the frontend with npm run build from frontend. For desktop and mobile fixtures run UI_URL=http://localhost:3000 python3 tests/listings.py against a running app with Playwright, Chromium and openpyxl installed.
