// A short-lived, tab-local handoff. Never store a candidate's evidence.
export function readDraft() {
  try {
    const job = JSON.parse(sessionStorage.getItem('companyJob'));
    if (job?.expires > Date.now() && typeof job.text === 'string') return job;
  } catch { /* Ignore broken browser data. */ }
  sessionStorage.removeItem('companyJob');
  return null;
}
