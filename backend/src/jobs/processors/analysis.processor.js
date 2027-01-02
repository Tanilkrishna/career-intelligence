const posthog = require('../../core/posthog');
const { VERSION, supported, indexDependencies } = require('../../services/evidence');
const githubTarget = require('../../modules/jobs/githubTarget');
const AppError = require('../../core/AppError');
const { roleScore } = require('../../modules/skills/roleScore');
const { applyGitHubScore, refreshMissingSkill } = require('../../modules/skills/githubScore');
const queue = require('../queue');
const UserSkill = require('../../modules/skills/userSkill.model');
const Skill = require('../../modules/skills/skill.model');
const CareerScore = require('../../modules/users/careerScore.model');
const githubProvider = require('../../providers/github.provider');
const codeAnalysisService = require('../../services/codeAnalysis.service');
const User = require('../../modules/users/user.model');
const JobRequirement = require('../../modules/jobs/jobRequirement.model');
const userService = require('../../modules/users/user.service');

async function complete(job, repoCount, totalPatterns) {
  await queue.update(job, {
    status: 'completed', progress: 100, currentStep: 'Completed',
    metadata: { repoCount, totalPatterns }
  });
}

exports.processAnalysisJob = async (job) => {
  if (!job?.leaseToken) throw new Error('A claimed analysis job is required');
  const { _id: jobId, userId, target: githubUrl } = job;
  posthog?.logger.info('Analysis job started', { job_id: String(jobId) });
  let lost = false;
  const heartbeat = setInterval(async () => {
    try {
      await queue.update(job);
    } catch (error) {
      lost = true;
    }
  }, queue.LEASE_MS / 3);
  const check = async (currentStep, progress) => {
    if (lost) throw new queue.LostLease();
    await queue.update(job, currentStep ? { currentStep, progress } : {});
  };

  try {
    await check();
    // The history subdocument ID is the job ID. A restart after the score
    // write only needs to acknowledge completion, even if GitHub is down.
    const committed = await CareerScore.findOne(
      { userId, 'history._id': jobId }, { 'history.$': 1 }
    ).lean();
    if (committed) {
      const entry = committed.history[0];
      await complete(job, entry.repoCount, entry.patternsDetected);
      return;
    }
    if (job.attempts > 3) throw new AppError('Scan interrupted repeatedly. Please run it again.', 503);
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    const { username, specificRepo } = githubTarget(githubUrl);
    await check('Reading public repository metadata...', 20);
    const repos = specificRepo ? [{ name: specificRepo }]
      : (await githubProvider.fetchUserRepos(username))
        .filter(repo => !repo.private && !repo.fork && repo.size !== 0).slice(0, 5);
    if (!repos.length) throw new AppError('No original nonempty public repositories found. Try a specific project.', 422);

    // One tree per repository for manifests, baseline and framework checks.
    for (const repo of repos) {
      repo.tree = await githubProvider.fetchRepoTree(username, repo.name, repo.default_branch);
    }
    await check('Reading dependencies and source files...', 35);
    const dependencies = await githubProvider.getDependencies(username, repos);
    const codeEvidence = specificRepo
      ? await codeAnalysisService.getRepoEvidence(username, specificRepo, repos[0].tree)
      : await codeAnalysisService.aggregateUserEvidence(username, repos);
    if (!codeEvidence.sample.parsedFiles) {
      throw new AppError('No readable JavaScript or TypeScript files were found in the sample. Try another repository.', 422);
    }

    // 2. Evaluate Skills
    await check('Calculating skill competency scores...', 70);
    
    const [masterSkills, saved] = await Promise.all([Skill.find(), UserSkill.find({ userId })]);
    const previous = new Map(saved.map(record => [String(record.skillId), record]));
    const hasPackage = indexDependencies(dependencies);
    const evaluatedSkills = [];

    for (const skill of masterSkills) {
      const existing = previous.get(String(skill._id));
      const isPresent = hasPackage(skill);
      const evidence = skill.normalizedAliases.map(alias => codeEvidence[alias])
        .find(item => item?.usageCount > 0);
      if (!isPresent && !evidence) {
        if (existing && refreshMissingSkill(existing, username, specificRepo)) {
          await check();
          await existing.save();
        }
        continue;
      }

      const record = existing || new UserSkill({ userId, skillId: skill._id });
      applyGitHubScore(record, isPresent, evidence, username, specificRepo);
      await check();
      evaluatedSkills.push(await record.save());
    }

    // 3. Compute Weighted CareerScore
    await check('Applying role-weighted model...', 90);
    
    const jobReq = await JobRequirement.findOne({ role: user.targetRole });
    const measurable = new Set(masterSkills.filter(skill => supported.has(skill.name)).map(skill => String(skill._id)));
    const targets = (jobReq?.requiredSkills || []).filter(req => measurable.has(String(req.skillId)));
    const { coreScore, depthBonus } = roleScore(
      targets, evaluatedSkills, user.experienceLevel
    );
    const momentum = 0;

    const computedCareerScore = Math.round(coreScore + depthBonus + momentum + (codeEvidence.engineeringBaseline?.score || 0));
    
    const totalPatterns = Object.values(codeEvidence)
      .reduce((sum, entry) => sum + (entry.usageCount || 0), 0);
    const repoCount = codeEvidence.sample.reposParsed;
    const score = Math.min(1000, computedCareerScore);
    const breakdown = {
      core: coreScore, depth: depthBonus, momentum,
      engineeringBaseline: codeEvidence.engineeringBaseline?.score || 0
    };
    await check();
    // Atomically guard both current score and history against a replay.
    await CareerScore.updateOne(
      { userId, 'history._id': { $ne: jobId } },
      {
        $set: { score, breakdown },
        $push: { history: {
          _id: jobId, version: VERSION, target: githubUrl.toLowerCase(), role: user.targetRole,
          experience: user.experienceLevel, eligible: codeEvidence.sample.eligible,
          skills: evaluatedSkills.filter(s => s.score > 0).map(s => String(s.skillId)),
          repoCount, filesAnalyzed: codeEvidence.sample.parsedFiles,
          patternsDetected: totalPatterns, score, breakdown, createdAt: new Date()
        } }
      },
      { upsert: true }
    );
    await complete(job, repoCount, totalPatterns);

    posthog?.capture({
      event: 'analysis_completed',
      properties: { job_id: String(jobId), career_score: score, skills_detected_count: evaluatedSkills.length }
    });

    // A streak failure must never replay an already committed score.
    try {
      await userService.updateActivityStreak(userId);
    } catch (error) {
      console.warn('[Processor] Activity streak update failed', error.name);
    }
  } catch (error) {
    if (error instanceof queue.LostLease || lost) return;
    // A database failure can have an unknown commit outcome. Leave the
    // lease to expire so the next claim checks the score before retrying.
    if (!error.isOperational && job.attempts <= 3) throw error;
    const message = error.isOperational ? error.message : 'Analysis could not finish. Please try again.';
    await queue.update(job, { currentStep: 'Failed', status: 'failed', error: message });
    posthog?.capture({ event: 'analysis_failed', properties: { job_id: String(jobId) } });
  } finally {
    clearInterval(heartbeat);
  }
};
