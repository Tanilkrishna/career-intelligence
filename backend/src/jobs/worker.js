const posthog = require('../core/posthog');
const mongoose = require('mongoose');
const queue = require('./queue');
const { processAnalysisJob } = require('./processors/analysis.processor');

let timer;
let claiming = false;
let running = 0;

async function tick() {
  if (claiming || running >= 4 || mongoose.connection.readyState !== 1) return;
  claiming = true;
  try {
    const job = await queue.claimNext();
    if (!job) return;
    running++;
    const run = () => processAnalysisJob(job);
    const processing = posthog
      ? posthog.withContext({ distinctId: String(job.userId) }, run, { fresh: true })
      : run();
    processing
      .catch(err => console.error('[Worker] Job will be recoverable after lease expiry', err.name))
      .finally(() => { running--; });
  } catch (err) {
    console.error('[Worker] Claim failed', err.name);
  } finally {
    claiming = false;
  }
}

exports.start = async () => {
  if (timer) return;
  await queue.initialize();
  if (!timer) timer = setInterval(tick, 2000);
};
exports.ready = () => Boolean(timer);

exports.stop = async () => {
  clearInterval(timer);
  timer = null;
  while (claiming || running) await new Promise(resolve => setTimeout(resolve, 100));
};
