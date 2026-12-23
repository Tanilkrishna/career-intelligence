const githubTarget = require('./githubTarget');
const AnalysisJob = require('./analysisJob.model');
const AppError = require('../../core/AppError');

exports.createAnalysisJob = async (userId, githubUrl) => {
  const { username, specificRepo } = githubTarget(githubUrl);
  const job = await AnalysisJob.create({
    userId,
    target: specificRepo ? username + '/' + specificRepo : username,
    status: 'queued',
    currentStep: 'Initializing',
    progress: 0
  });

  // Newly created documents still contain fields marked select:false.
  const { _id, status, currentStep, progress, metadata, createdAt, updatedAt } = job;
  return { _id, id: job.id, userId, status, currentStep, progress, metadata, createdAt, updatedAt };
};

exports.getJobStatus = async (jobId, userId) => {
  const job = await AnalysisJob.findOne({ _id: jobId, userId });
  if (!job) {
    throw new AppError('Analysis job not found', 404);
  }
  return job;
};
