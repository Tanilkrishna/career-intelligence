# Recruiter and administrator guide

Use the same sign-in as the student dashboard. No default administrator or self-service role grants are shipped. Use a stable JWT_SECRET in deployments. When upgrading, legacy accounts and tokens without a version start as candidates at version zero. The legacy free-text role field has no authorization effect.

## First administrator

From backend, point MONGO_URI to the intended database using your secret manager. Verify ownership of an existing account independently, then run this operator-only command with the exact account ID and email.

```sh
node scripts/grant-admin.js <account-id> <account-email>
```

The account signs in again at /login and lands at /admin. Do not grant privileges to sample accounts. Restrict database and shell permissions to trusted operators. Use a dedicated administrator account.

## Access decisions

1. The applicant signs in, opens /access from onboarding or Hiring & access, and submits company details and professional evidence.
2. Independently verify control of the account email and employment through a trusted company contact. The submitted website and profile are untrusted text. The app records the administrator's confirmation. It does not send verification emails.
3. Approve with a stable organization ID such as a verified company domain. Recruiters with matching IDs see the same positions and descriptions. Never reuse an ID for unrelated organizations.
4. Reject requests that fail checks. Revoke a recruiter to return the account to candidate access. Suspension also blocks sign-in. Restoration returns the account to candidate access and requires fresh approval.
5. Review access history and recent events in /admin. Recheck affiliation periodically. A role change increments the account version, invalidating all old access and refresh tokens on their next request. Open pages check on focus and approximately every 20 seconds when active. Background tabs and offline clients can take longer. The browser cannot recall information someone already viewed.

## Interview workflow

- At /recruiter create a position and check the extracted requirements. Position descriptions are stored with the organization. Do not include applicant information in a description.
- Invite an existing candidate using the exact account email. Invitations are in-app only. Each recruiter can send one invitation per position and candidate during its lifetime. Use a fresh invitation after a role change. A revoked recruiter's prior reviews stay inaccessible after reapproval.
- The candidate scans public GitHub code in the dashboard and previews references under /access. They can decline or share a snapshot of one project per invitation. No matching code means the candidate needs a separate manual interview path. Public repository access does not establish contribution.
- On first open the server ranks up to 40 sampled references by job requirements and optional local MiniLM similarity. Install the local model using the README setup command. If unavailable, the guide uses requirement matching. The server selects seven structured prompts, including implementation-specific guidance and a live task. No external AI service receives the project. File links open GitHub HEAD and can drift. Check the sampled blob identifier where available.
- Ask candidates to explain their role, tests, design decisions and use of tools. Interviewers can select observations to see follow-ups and save private notes. Reports belong only to the inviting recruiter within that organization and access version. Neither candidates nor administrators can request guides. The workspace compares opened reviews by skill and assigns no hiring rank. Do not infer AI authorship or reject candidates from missing public code.
- Withdrawal removes the stored snapshot, guide and notes. Deleting scan history alone leaves an authorized snapshot intact. Access ends 30 days after invitation. MongoDB TTL cleanup follows asynchronously. Activity metadata expires after 180 days. Role decisions remain on the account. Configure appropriate backup retention and review local employment and privacy requirements before any live pilot.

## Checks

Run npm test with ASSESSMENT_TEST_URI set to a disposable local MongoDB instance. For the three-user browser check run the API against mongodb://127.0.0.1:31989/hiring_ui, launch Vite at localhost:5173, and run python tests/hiring.py with Python Playwright and Chromium. This creates synthetic accounts and example scan evidence. Never use a live database.
