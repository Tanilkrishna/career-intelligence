const { roleScore } = require('../../modules/skills/roleScore');
const { applyGitHubScore } = require('../../modules/skills/githubScore');
const AnalysisJob = require('../../modules/jobs/analysisJob.model');
const UserSkill = require('../../modules/skills/userSkill.model');
const Skill = require('../../modules/skills/skill.model');
const CareerScore = require('../../modules/users/careerScore.model');
const githubProvider = require('../../providers/github.provider');
const codeAnalysisService = require('../../services/codeAnalysis.service');
const User = require('../../modules/users/user.model');
const JobRequirement = require('../../modules/jobs/jobRequirement.model');
const userService = require('../../modules/users/user.service');

exports.processAnalysisJob = async (jobData, attempt = 1) => {
  const { jobId, userId, githubUrl } = jobData;
  const job = await AnalysisJob.findById(jobId);
  if (!job) return;

  const MAX_ATTEMPTS = 3;

  try {
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    const [username, specificRepo] = githubUrl.trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .split(/[?#]/)[0].split('/');

    if (!username) throw new Error("Invalid GitHub Username or URL");

    // 1. Fetch Repos/Dependencies
    await updateJob(job, `Scanning repositories for ${username}...`, 20);
    
    let dependencies = [];
    let codeEvidence = {};


    if (specificRepo) {
      await updateJob(job, `Analyzing specific repo: ${specificRepo}...`, 30);

      const tree = await githubProvider.fetchRepoTree(username, specificRepo);
      const packageFiles = tree.filter(node => node.type === 'blob' && node.path.endsWith('package.json'));
      
      for (const file of packageFiles) {
        const content = await githubProvider.fetchFileContent(username, specificRepo, file.path);
        if (content) {
          try {
            const pkg = JSON.parse(content);
            const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
            dependencies.push(...Object.keys(deps));
          } catch (e) {}
        }
      }
      codeEvidence = await codeAnalysisService.getRepoEvidence(username, specificRepo);
      if (!codeEvidence) throw new Error("Repository analysis failed");
    } else {

      dependencies = await githubProvider.getUserDependencies(username);
      codeEvidence = await codeAnalysisService.aggregateUserEvidence(username);
    }

    // 2. Evaluate Skills
    await updateJob(job, 'Calculating skill competency scores...', 70);
    
    const masterSkills = await Skill.find();
    const evaluatedSkills = [];

    for (const skill of masterSkills) {
      
      const isPresent = dependencies.some(dep => {
        const normDep = dep.toLowerCase().replace(/[^a-z0-9]/g, '');
        return skill.normalizedAliases.some(alias => 
          normDep === alias
        );
      });

      const evidence = skill.normalizedAliases.map(alias => codeEvidence?.[alias])
        .find(item => item?.usageCount > 0);
      if (!isPresent && !evidence) continue;

      const key = { userId, skillId: skill._id };
      const record = await UserSkill.findOne(key) || new UserSkill(key);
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
    
    // Growth Layer: Update Streak
    await userService.updateActivityStreak(userId);
    
  } catch (error) {
    console.error(`[Processor] Error processing job ${jobId} (Attempt ${attempt}):`, error.message);
    
    if (attempt < MAX_ATTEMPTS) {
      const delay = Math.pow(2, attempt) * 1000; // Exponential backoff: 2s, 4s...
      console.log(`[Processor] Retrying job ${jobId} in ${delay/1000}s...`);
      await updateJob(job, `Transient error. Retrying (${attempt}/${MAX_ATTEMPTS})...`, job.progress);
      
      setTimeout(() => {
        this.processAnalysisJob(jobData, attempt + 1);
      }, delay);
    } else {
      await updateJob(job, 'Failed', job.progress, 'failed', error.message);
    }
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
