const { popJob } = require('./queue');
const { processAnalysisJob } = require('./processors/analysis.processor');

const activeUsers = new Set();
setInterval(async () => {
  const job = popJob(activeUsers);
  if (!job) return;
  const key = String(job.userId);
  activeUsers.add(key);
  try {
    await processAnalysisJob(job);
  } catch (error) {
    console.error('[Worker] Could not persist job state', job.jobId, error.name);
  } finally {
    activeUsers.delete(key);
  }
}, 2000);
