const z = require('zod');
const analysisService = require('./analysis.service');
const catchAsync = require('../../core/catchAsync');
const { successResponse } = require('../../shared/response');
const posthog = require('../../core/posthog');

const runAnalysisSchema = z.object({
  githubUrl: z.string().min(1, "GitHub URL or username is required")
});

const statusSchema = z.object({
  jobId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid Job ID format")
});

exports.runAnalysis = catchAsync(async (req, res) => {
  const parsedData = runAnalysisSchema.parse(req.body);
  const userId = req.user.id;

  const job = await analysisService.createAnalysisJob(userId, parsedData.githubUrl);

  posthog?.capture({
    event: 'analysis_requested',
    properties: {
      job_id: String(job._id),
      analysis_scope: parsedData.githubUrl.includes('/') ? 'repository' : 'profile'
    }
  });

  return successResponse(res, 202, job, 'Analysis job queued successfully');
});

exports.getAnalysisStatus = catchAsync(async (req, res) => {
  const { jobId } = statusSchema.parse(req.params);
  
  const jobStatus = await analysisService.getJobStatus(jobId, req.user.id);
  return successResponse(res, 200, jobStatus, 'Analysis job status retrieved');
});
