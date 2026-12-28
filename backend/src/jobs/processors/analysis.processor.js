const { indexDependencies, scoreEvidence } = require('../../services/evidence');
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

    let username = githubUrl.split('/').pop().trim();
    let specificRepo = null;

    if (githubUrl.includes('/')) {
      const parts = githubUrl.replace(/\/$/, '').split('/');
      if (parts.length >= 2) {
        specificRepo = parts.pop();
        username = parts.pop();
      }
    }

    if (!username) throw new Error("Invalid GitHub Username or URL");

    // 1. Fetch Repos/Dependencies
    await updateJob(job, `Scanning repositories for ${username}...`, 20);
    
    let dependencies = [];
    let codeEvidence = {};

    let totalReposScanned = 0;
    if (specificRepo) {
      await updateJob(job, `Analyzing specific repo: ${specificRepo}...`, 30);
      totalReposScanned = 1;
      const tree = await githubProvider.fetchRepoTree(username, specificRepo);
      const packageFiles = tree.filter(node => node.type === 'blob' && node.path.split('/').pop() === 'package.json' && !node.path.split('/').includes('node_modules'));
      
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
    } else {
      const repos = await githubProvider.fetchUserRepos(username);
      totalReposScanned = repos.length;
      dependencies = await githubProvider.getUserDependencies(username);
      codeEvidence = await codeAnalysisService.aggregateUserEvidence(username);
    }

    // 2. Evaluate Skills
    await updateJob(job, 'Calculating skill competency scores...', 70);
    
    const masterSkills = await Skill.find();
    const evaluatedSkills = [];

    const hasPackage = indexDependencies(dependencies);
    for (const skill of masterSkills) {
      const normalizedName = skill.normalizedAliases[0];
      
      const isPresent = hasPackage(skill);

      const evidence = codeEvidence[normalizedName] || null;

      if (isPresent || evidence) {
        const { score, implementation } = scoreEvidence(isPresent, evidence);
        const savedSkill = await UserSkill.findOneAndUpdate(
          { userId, skillId: skill._id },
          { 
            score, 
            confidence: implementation ? 0.8 : 0,
            evidence: [
              { source: 'dependency', rawScore: isPresent && implementation ? 100 : 0, metadata: { detected: isPresent } },
              { 
                source: 'code_patterns', 
                rawScore: implementation,
                metadata: { repos: evidence ? evidence.repos : [] }
              }
            ],
            lastEvaluatedAt: new Date()
          },
          { upsert: true, returnDocument: 'after' }
        );
        evaluatedSkills.push(savedSkill);
      }
    }

    // 3. Compute Weighted CareerScore
    await updateJob(job, 'Applying role-weighted model...', 90);
    
    const jobReq = await JobRequirement.findOne({ role: user.targetRole });
    let coreScore = 0;
    let depthBonus = 0;
    let momentum = 50; // Base momentum for V1

    if (jobReq) {
      const mandatorySkills = jobReq.requiredSkills.filter(s => s.priority === 'Mandatory');
      const metMandatory = mandatorySkills.filter(ms => {
        const evaluated = evaluatedSkills.find(es => es.skillId.toString() === ms.skillId.toString());
        return evaluated && evaluated.score >= 40; // Threshold for "Met"
      }).length;

      // 1. Core Score (max 600)
      coreScore = mandatorySkills.length ? (metMandatory / mandatorySkills.length) * 600 : 0;

      // 2. Depth Bonus (max 300)
      const avgSkillScore = evaluatedSkills.length > 0 
        ? evaluatedSkills.reduce((acc, s) => acc + s.score, 0) / evaluatedSkills.length 
        : 0;
      depthBonus = Math.min(300, avgSkillScore * 3);

      // 3. Penalty for missing mandatory skills
      if (metMandatory < mandatorySkills.length) {
        const penaltyMultiplier = 0.7;
        coreScore *= penaltyMultiplier;
        depthBonus *= penaltyMultiplier;
      }
    }

    const computedCareerScore = Math.round(coreScore + depthBonus + momentum + (codeEvidence.engineeringBaseline?.score || 0));
    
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

    // Capture Metadata for "WOW" effect
    let totalPatterns = 0;
    Object.values(codeEvidence).forEach(evidence => {
      if (evidence.usageCount) totalPatterns += evidence.usageCount;
    });
    job.metadata = { repoCount: totalReposScanned, totalPatterns };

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
