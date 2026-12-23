const githubTarget = require('../../modules/jobs/githubTarget');
const AppError = require('../../core/AppError');
const { roleScore } = require('../../modules/skills/roleScore');
const { applyGitHubScore, refreshMissingSkill } = require('../../modules/skills/githubScore');
const AnalysisJob = require('../../modules/jobs/analysisJob.model');
const UserSkill = require('../../modules/skills/userSkill.model');
const Skill = require('../../modules/skills/skill.model');
const CareerScore = require('../../modules/users/careerScore.model');
const githubProvider = require('../../providers/github.provider');
const codeAnalysisService = require('../../services/codeAnalysis.service');
const User = require('../../modules/users/user.model');
const JobRequirement = require('../../modules/jobs/jobRequirement.model');
const userService = require('../../modules/users/user.service');

exports.processAnalysisJob = async (jobData) => {
  const { jobId, userId, githubUrl } = jobData;
  const job = await AnalysisJob.findOne({ _id: jobId, userId });
  if (!job) return;


  try {
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    const { username, specificRepo } = githubTarget(githubUrl);
    await updateJob(job, 'Reading public repository metadata...', 20);
    const repos = specificRepo ? [{ name: specificRepo }]
      : (await githubProvider.fetchUserRepos(username))
        .filter(repo => !repo.private && repo.size !== 0).slice(0, 5);
    if (!repos.length) throw new AppError('No nonempty public repositories found.', 422);

    // One tree per repository for manifests, baseline and framework checks.
    for (const repo of repos) {
      repo.tree = await githubProvider.fetchRepoTree(username, repo.name, repo.default_branch);
    }
    await updateJob(job, 'Reading dependencies and source files...', 35);
    const dependencies = await githubProvider.getDependencies(username, repos);
    const codeEvidence = specificRepo
      ? await codeAnalysisService.getRepoEvidence(username, specificRepo, repos[0].tree)
      : await codeAnalysisService.aggregateUserEvidence(username, repos);
    if (!codeEvidence.sample.parsedFiles) {
      throw new AppError('No readable JavaScript or TypeScript files were found in the sample. Try another repository.', 422);
    }

    // 2. Evaluate Skills
    await updateJob(job, 'Calculating skill competency scores...', 70);
    
    const [masterSkills, saved] = await Promise.all([Skill.find(), UserSkill.find({ userId })]);
    const previous = new Map(saved.map(record => [String(record.skillId), record]));
    const installed = new Set(dependencies.map(dep => dep.toLowerCase().replace(/[^a-z0-9]/g, '')));
    const evaluatedSkills = [];

    for (const skill of masterSkills) {
      const existing = previous.get(String(skill._id));
      const isPresent = skill.normalizedAliases.some(alias => installed.has(alias));
      const evidence = skill.normalizedAliases.map(alias => codeEvidence[alias])
        .find(item => item?.usageCount > 0);
      if (!isPresent && !evidence) {
        if (existing && refreshMissingSkill(existing, username, specificRepo)) await existing.save();
        continue;
      }

      const record = existing || new UserSkill({ userId, skillId: skill._id });
      applyGitHubScore(record, isPresent, evidence, username, specificRepo);
      evaluatedSkills.push(await record.save());
    }

    // 3. Compute Weighted CareerScore
    await updateJob(job, 'Applying role-weighted model...', 90);
    
    const jobReq = await JobRequirement.findOne({ role: user.targetRole });
    const { coreScore, depthBonus } = roleScore(
      jobReq?.requiredSkills ?? [], evaluatedSkills, user.experienceLevel
    );
    const momentum = 0;

    const computedCareerScore = Math.round(coreScore + depthBonus + momentum + (codeEvidence.engineeringBaseline?.score || 0));
    
    const totalPatterns = Object.values(codeEvidence)
      .reduce((sum, entry) => sum + (entry.usageCount || 0), 0);
    await CareerScore.findOneAndUpdate(
      { userId },
      { 
        $set: {
          score: Math.min(1000, computedCareerScore), 
          breakdown: { 
            core: Math.round(coreScore), 
            depth: Math.round(depthBonus), 
            momentum: Math.round(momentum),
            engineeringBaseline: codeEvidence.engineeringBaseline?.score || 0
          } 
        },
        $push: {
          history: {
            filesAnalyzed: codeEvidence.sample?.parsedFiles,
            patternsDetected: totalPatterns,
            score: Math.min(1000, computedCareerScore),
            breakdown: { 
              core: Math.round(coreScore), 
              depth: Math.round(depthBonus), 
              momentum: Math.round(momentum),
              engineeringBaseline: codeEvidence.engineeringBaseline?.score || 0
            },
            createdAt: new Date()
          }
        }
      },
      { upsert: true }
    );

    job.metadata = { repoCount: codeEvidence.sample?.reposParsed ?? 0, totalPatterns };

    // Step 6: Update AnalysisJob to completed
    await updateJob(job, 'Completed', 100, 'completed');
    
    // A streak failure must never replay an already committed score.
    try {
      await userService.updateActivityStreak(userId);
    } catch (error) {
      console.warn('[Processor] Activity streak update failed', error.name);
    }
  } catch (error) {
    const message = error.isOperational ? error.message : 'Analysis could not finish. Please try again.';
    console.error('[Processor] Job failed', jobId, error.name);
    await updateJob(job, 'Failed', job.progress, 'failed', message);
  }
};

// Helper to update job status
async function updateJob(job, step, progress, status = 'running', errorMsg = null) {
  job.currentStep = step;
  job.progress = progress;
  job.status = status;
  if (errorMsg) job.error = errorMsg;
  await job.save();
}
