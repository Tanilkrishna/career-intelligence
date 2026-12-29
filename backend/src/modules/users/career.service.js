const { supported, VERSION } = require('../../services/evidence');
const { targetFor } = require('../skills/roleScore');
const CareerScore = require('./careerScore.model');
const UserSkill = require('../skills/userSkill.model');
const JobRequirement = require('../jobs/jobRequirement.model');
const User = require('./user.model');
const Project = require('../projects/project.model');
const Skill = require('../skills/skill.model');
const AppError = require('../../core/AppError');
const ChatSession = require('./chatSession.model');
const aiService = require('../../services/ai.service');
const UserProject = require('../projects/userProject.model');

// Each dashboard request shares one user, one gap calculation and one project list.
// Nothing is cached between accounts or across requests.
async function loadUser(userId) {
  const user = await User.findById(userId).select('targetRole experienceLevel dailyTime projectsCompleted').lean();
  if (!user) throw new AppError('User not found', 404);
  return user;
}

function loadProjects() {
  return Project.find().populate('targetSkillIds', 'name').lean();
}

function comparable(row, last) {
  return last?.version === VERSION && row.version === VERSION && row.role === last.role &&
    row.target === last.target && row.experience === last.experience;
}

exports.getCareerState = async (userId, { includeRecommendations = true } = {}) => {
  const [user, savedScore, projects, activeProjects] = await Promise.all([
    loadUser(userId), CareerScore.findOne({ userId }),
    includeRecommendations ? loadProjects() : null, this.getActiveProjects(userId)
  ]);
  const gaps = await loadGaps(user);
  const score = describeScore(user, savedScore, gaps);
  const last = score.history.at(-1);
  const previous = last?.version === VERSION && score.history.slice(0, -1).reverse()
    .find(row => comparable(row, last));
  const change = previous ? {
    points: last.score - previous.score,
    added: last.skills.filter(id => !previous.skills.includes(id)).length,
    removed: previous.skills.filter(id => !last.skills.includes(id)).length
  } : null;
  const recommendations = includeRecommendations ? await rankProjects(user, gaps, projects, activeProjects) : [];

  return {
    careerScore: score,
    gaps,
    recommendations,
    activeProjects,
    userLevel: user.projectsCompleted || 0,
    analysisMetadata: {
      change, eligible: last?.eligible, version: last?.version, repoCount: last?.repoCount,
      filesAnalyzed: score.history?.at(-1)?.filesAnalyzed ?? null,
      patternsDetected: score.history?.at(-1)?.patternsDetected ?? null
    }
  };
};

exports.getCareerScore = async (userId) => {
  const [user, score] = await Promise.all([loadUser(userId), CareerScore.findOne({ userId })]);
  return describeScore(user, score, score ? await loadGaps(user) : []);
};

function describeScore(user, score, gaps) {
  if (!score || (score.history.at(-1)?.role && score.history.at(-1).role !== user.targetRole)) {
    // Return a default empty score for new users to prevent 404s
    return {
      score: 0,
      breakdown: { core: 0, depth: 0, momentum: 0 },
      history: [],
      weeksToReady: null
    };
  }

  // Calculate "Weeks to Ready" (Career GPS)
  const totalGapScore = gaps.reduce((acc, gap) => acc + gap.urgencyScore, 0);
  
  let weeksToReady = null;
  if (user.dailyTime > 0 && totalGapScore > 0) {
    // Assumption: 1 point of urgency takes ~15 mins of focused work to close
    const totalMinutesNeeded = totalGapScore * 15; 
    weeksToReady = Math.ceil(totalMinutesNeeded / (user.dailyTime * 7));
  }

  // Never compare different scoring versions, targets, roles or experience settings.
  const last = score.history.at(-1);
  const weekAgo = Date.now() - 7 * 86400000;
  const prior = score.history.slice(0, -1).reverse()
    .find(row => comparable(row, last) && row.createdAt <= weekAgo);
  const weeklyGain = prior ? score.score - prior.score : undefined;

  const readinessPercentage = Math.round((score.score / 1000) * 100);

  // Milestone Messages
  let milestoneMessage = "Keep building to unlock your potential.";
  if (readinessPercentage >= 80) milestoneMessage = "Review the strongest examples from this scan.";
  else if (readinessPercentage >= 60) milestoneMessage = "Check your remaining role requirements.";
  else if (readinessPercentage >= 40) milestoneMessage = "Review the most important gaps in the sample.";

  return {
    ...score.toObject(),
    weeksToReady,
    readinessPercentage,
    weeklyGain,
    milestoneMessage
  };
};

exports.getCareerGaps = async userId => loadGaps(await loadUser(userId));

async function loadGaps(user) {
  if (!user.targetRole) return [];
  const [jobReq, userSkills] = await Promise.all([
    JobRequirement.findOne({ role: user.targetRole }).lean(),
    UserSkill.find({ userId: user._id }).select('skillId score evidence').lean()
  ]);
  if (!jobReq) return [];
  const userSkillMap = new Map(userSkills.map(us => [String(us.skillId), us]));
  const required = jobReq.requiredSkills.filter(item => item.skillId);
  const skills = await Skill.find({ _id: { $in: required.map(item => item.skillId) } })
    .select('name description').lean();
  const byId = new Map(skills.map(skill => [String(skill._id), skill]));

  let rawGaps = [];

  for (const reqSkill of required) {
    const key = String(reqSkill.skillId);
    const userSkill = userSkillMap.get(key);
    const userScore = userSkill?.score ?? 0;
    const adjustedTargetScore = targetFor(reqSkill, user.experienceLevel);
    
    if (userScore < adjustedTargetScore) {
      const skillDoc = byId.get(key);
      
      // Multipliers
      const priorityMultiplier = reqSkill.priority === 'Mandatory' ? 1.5 : 
                                 reqSkill.priority === 'Bonus' ? 0.5 : 1.0;
      
      // Formulas
      const weight = reqSkill.weight || 5; // Default weight to 5 if not specified
      const gapSeverity = Math.max(0, (adjustedTargetScore - userScore) / adjustedTargetScore);
      const gapUrgency = gapSeverity * weight * priorityMultiplier;
      
      
      rawGaps.push({
        skillId: reqSkill.skillId,
        skill: skillDoc ? skillDoc.name : 'Unknown Skill',
        userScore,
        hasScore: userSkill?.score > 0,
        scannable: supported.has(skillDoc?.name),
        proofs: userSkill?.evidence?.find(e => e.source === 'code_patterns')?.metadata?.locations || [],
        targetScore: Math.round(adjustedTargetScore),
        gapUrgency,
        priority: reqSkill.priority,
        description: skillDoc ? skillDoc.description : 'This skill is essential for the target role.',
        evidence: userSkill ? userSkill.evidence : []
      });
    }
  }

  if (rawGaps.length === 0) return [];

  const maxUrgency = 15; // maximum weight 10 × mandatory multiplier 1.5
  const gaps = rawGaps.map(g => {
    const normalizedUrgency = maxUrgency > 0 ? Math.round((g.gapUrgency / maxUrgency) * 100) : 0;
      
      // Status Labels & Urgency
      let status = 'Stable';
      if (normalizedUrgency >= 70) status = 'High priority';
      else if (normalizedUrgency >= 30) status = 'Moderate Gap';
      else if (normalizedUrgency > 0) status = 'Minor Gap';

      // Action Clarity
      const difficulty = normalizedUrgency >= 70 ? 'Hard' : (normalizedUrgency >= 30 ? 'Medium' : 'Easy');
      const estTime = normalizedUrgency >= 70 ? '6-8 hours' : (normalizedUrgency >= 30 ? '2-3 hours' : '1 hour');

      return {
        ...g,
        urgencyScore: normalizedUrgency,
        severity: normalizedUrgency, // 0-100 severity weighting
        difficulty,
        estTime,
        status: !g.scannable ? "Outside scanner coverage" : !g.hasScore ? "Unconfirmed" : status,
        careerImpact: g.priority,
        impactExplanation: g.description,
        reason: !g.scannable ? "Review this skill manually. Automated code checks are unavailable." : g.hasScore
          ? `${g.priority} skill for ${user.targetRole} with a score below target`
          : `No current GitHub evidence for ${g.skill} in this sample`
      };
    });

    // Sort by urgency descending and take top 5
    return gaps.sort((a, b) => Number(b.scannable) - Number(a.scannable) || b.urgencyScore - a.urgencyScore).slice(0, 5);
  };


exports.getRecommendations = async (userId) => {
  const [user, projects, active] = await Promise.all([
    loadUser(userId), loadProjects(), this.getActiveProjects(userId)
  ]);
  return rankProjects(user, await loadGaps(user), projects, active);
};

async function rankProjects(user, gaps, projects, active) {
  const started = new Set(active.map(p => p.title));
  const ranked = [];
  for (const project of projects) {
    if (started.has(project.title)) continue;
    const targets = project.targetSkillIds.filter(Boolean);
    const ids = new Set(targets.map(s => String(s._id)));
    const matches = gaps.filter(g => ids.has(String(g.skillId)));
    if (!matches.length) continue;
    const matchedSkills = matches.map(g => g.skill);
    const priority = matches.reduce((sum, gap) => sum + gap.gapUrgency, 0);
    const distance = Math.abs(project.difficultyScore - (matches[0].userScore + 10));
    ranked.push({ priority, distance, project, matchedSkills, targets });
  }
  ranked.sort((a, b) => b.priority - a.priority || a.distance - b.distance ||
    a.project.title.localeCompare(b.project.title));

  return Promise.all(ranked.slice(0, 3).map(async ({ project, matchedSkills, targets }) => {
    const result = await aiService.generateProjectEnrichment({
      role: user.targetRole, gaps: matchedSkills, level: user.experienceLevel
    }, {
      title: project.title, description: project.description,
      difficulty: project.difficulty, skills: targets.map(s => s.name),
      requirements: project.requirements, matchedSkills,
      learningStyle: 'Role practice',
      whyRecommended: 'Practice ' + matchedSkills.join(', ') + ' against the targets for ' + user.targetRole + '.'
    });
    if (!Array.isArray(result.requirements) || !result.requirements.length) {
      result.requirements = project.requirements;
    }
    return result;
  }));
};

exports.startProject = async (userId, projectData) => {
  // Check if project already exists
  const existing = await UserProject.findOne({ userId, title: projectData.title, status: 'In Progress' });
  if (existing) {
    return existing;
  }

  const userProject = await UserProject.create({
    userId,
    title: projectData.title,
    description: projectData.description,
    difficulty: projectData.difficulty,
    skills: projectData.skills,
    tasks: (projectData.requirements || []).map(r => ({ label: r, completed: false })),
    status: 'In Progress',
    progress: 0
  });

  return userProject;
};

exports.submitProject = async (userId, projectId, githubUrl) => {
  const project = await UserProject.findOne({ _id: projectId, userId });
  if (!project) throw new AppError('Project not found', 404);

  if (typeof githubUrl !== 'string' || !/^https:\/\/github\.com\/[a-z0-9-]+\/[\w.-]+\/?$/i.test(githubUrl)) {
    throw new AppError('Enter a GitHub repository URL.', 400);
  }
  if (project.status !== 'In Progress' || project.tasks.some(task => !task.completed)) {
    throw new AppError('Complete the remaining project tasks first.', 409);
  }
  project.status = 'Completed';
  project.githubUrl = githubUrl;
  project.completedAt = new Date();
  project.verificationResults = {
    verified: false, scoreGain: 0, feedback: 'Completion recorded. Run a repository analysis to update your score.'
  };
  await project.save();
  const score = (await CareerScore.findOne({ userId }))?.score ?? 0;
  return { project, beforeScore: score, afterScore: score, gain: 0 };
};

exports.getActiveProjects = async (userId) => {
  return await UserProject.find({ userId, status: 'In Progress' }).sort({ createdAt: -1 });
};

exports.toggleProjectTask = async (userId, projectId, taskId) => {
  const project = await UserProject.findOne({ _id: projectId, userId });
  if (!project) throw new AppError('Project not found', 404);

  if (project.status !== 'In Progress') throw new AppError('Project is closed.', 409);
  const task = project.tasks.id(taskId);
  if (!task) throw new AppError('Task not found', 404);

  task.completed = !task.completed;
  
  // 1. Update overall progress percentage
  const completedCount = project.tasks.filter(t => t.completed).length;
  project.progress = Math.round((completedCount / project.tasks.length) * 100);
  project.lastTaskUpdate = new Date();
  
  await project.save();

  return project;
};

exports.getChatSessions = async (userId, projectId) => {
  return await ChatSession.find({ userId, projectId }).sort({ updatedAt: -1 });
};

exports.startChatSession = async (userId, projectId, title) => {
  return await ChatSession.create({
    userId,
    projectId,
    title: title || `Session ${new Date().toLocaleDateString()}`,
    messages: []
  });
};

exports.getChatHistory = async (userId, sessionId) => {
  const session = await ChatSession.findOne({ _id: sessionId, userId });
  if (!session) throw new AppError('Chat session not found', 404);
  return session;
};

exports.sendChatMessage = async (userId, sessionId, query) => {
  const session = await ChatSession.findOne({ _id: sessionId, userId });
  if (!session) throw new AppError('Chat session not found', 404);

  const project = await UserProject.findById(session.projectId);
  const user = await User.findById(userId);

  // Format history for AI
  const history = session.messages.map(m => ({
    query: m.role === 'user' ? m.content : '',
    response: m.role === 'assistant' ? m.content : ''
  })).filter(h => h.query || h.response);

  // Since map creates separate objects for query/response, we need to group them properly for the AI service
  const formattedHistory = [];
  for (let i = 0; i < session.messages.length; i += 2) {
    const userMsg = session.messages[i];
    const assistantMsg = session.messages[i+1];
    
    if (userMsg && assistantMsg) {
      formattedHistory.push({
        query: userMsg.content,
        response: assistantMsg.content
      });
    }
  }

  const aiResponse = await aiService.getProjectHelp({
    level: user.experienceLevel,
    role: user.targetRole
  }, project, query, formattedHistory);

  // Save to DB
  session.messages.push({ role: 'user', content: query });
  session.messages.push({ role: 'assistant', content: aiResponse });
  await session.save();

  return aiResponse;
};
