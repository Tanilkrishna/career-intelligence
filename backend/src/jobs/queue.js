// A simple in-memory queue for V1
const jobQueue = [];

exports.pushJob = (jobData) => {
  jobQueue.push(jobData);
  console.log(`[Queue] Job pushed: ${jobData.jobId}`);
};

exports.popJob = (activeUsers = new Set()) => {
  const index = jobQueue.findIndex(job => !activeUsers.has(String(job.userId)));
  return index === -1 ? undefined : jobQueue.splice(index, 1)[0];
};

exports.getQueueLength = () => {
  return jobQueue.length;
};
