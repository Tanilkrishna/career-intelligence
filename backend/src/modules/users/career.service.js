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

exports.getCareerState = async (userId) => {
  const [user, score, gaps, recommendations, activeProjects] = await Promise.all([
    User.findById(userId),
    this.getCareerScore(userId),
    this.getCareerGaps(userId),
    this.getRecommendations(userId),
    this.getActiveProjects(userId)
  ]);

  return {
    careerScore: score,
    gaps,
    recommendations,
    activeProjects,
    userLevel: user.projectsCompleted || 0,
    analysisMetadata: {
      filesAnalyzed: score.history?.at(-1)?.filesAnalyzed ?? null,
      patternsDetected: score.history?.at(-1)?.patternsDetected ?? null
    }
  };
};

exports.getCareerScore = async (userId) => {
  const user = await User.findById(userId);
  let score = await CareerScore.findOne({ userId });
  
  if (!score) {
    // Return a default empty score for new users to prevent 404s
    return {
      score: 0,
      breakdown: { core: 0, depth: 0, momentum: 0 },
      history: [],
      weeksToReady: null
    };
  }

  // Calculate "Weeks to Ready" (Career GPS)
  const gaps = await this.getCareerGaps(userId);
  const totalGapScore = gaps.reduce((acc, gap) => acc + gap.urgencyScore, 0);
  
  let weeksToReady = null;
  if (user.dailyTime > 0 && totalGapScore > 0) {
    // Assumption: 1 point of urgency takes ~15 mins of focused work to close
    const totalMinutesNeeded = totalGapScore * 15; 
    weeksToReady = Math.ceil(totalMinutesNeeded / (user.dailyTime * 7));
  }

  // Calculate Weekly Gain
  let weeklyGain = 0;
  if (score.history && score.history.length > 1) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const historicalScore = score.history
      .filter(h => h.createdAt <= sevenDaysAgo)
      .sort((a, b) => b.createdAt - a.createdAt)[0];
    
    if (historicalScore) {
      weeklyGain = score.score - historicalScore.score;
    } else {
      // If no history > 7 days, just show total gain
      weeklyGain = score.score - score.history[0].score;
    }
  }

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

exports.getCareerGaps = async (userId) => {
  const user = await User.findById(userId);
  if (!user || !user.targetRole) return [];

  const jobReq = await JobRequirement.findOne({ role: user.targetRole });
  if (!jobReq) return [];

  const userSkills = await UserSkill.find({ userId });
  const userSkillMap = new Map(userSkills.map(us => [us.skillId.toString(), us.score]));

  let rawGaps = [];

  for (const reqSkill of jobReq.requiredSkills) {
    const userScore = userSkillMap.get(reqSkill.skillId.toString()) || 0;
    const adjustedTargetScore = targetFor(reqSkill, user.experienceLevel);
    
    if (userScore < adjustedTargetScore) {
      const skillDoc = await Skill.findById(reqSkill.skillId);
      
      // Multipliers
      const priorityMultiplier = reqSkill.priority === 'Mandatory' ? 1.5 : 
                                 reqSkill.priority === 'Bonus' ? 0.5 : 1.0;
      
      // Formulas
      const weight = reqSkill.weight || 5; // Default weight to 5 if not specified
      const gapSeverity = Math.max(0, (adjustedTargetScore - userScore) / adjustedTargetScore);
      const gapUrgency = gapSeverity * weight * priorityMultiplier;
      
      const userSkill = userSkills.find(us => us.skillId.toString() === reqSkill.skillId.toString());
      
      rawGaps.push({
        skillId: reqSkill.skillId,
        skill: skillDoc ? skillDoc.name : 'Unknown Skill',
        userScore,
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
        status,
        careerImpact: g.priority,
        impactExplanation: g.description,
        reason: `${g.priority} skill for ${user.targetRole} but currently below target`
      };
    });

    // Sort by urgency descending and take top 5
    return gaps.sort((a, b) => b.urgencyScore - a.urgencyScore).slice(0, 5);
  };


exports.getRecommendations = async (userId) => {
  const [user, gaps, projects, active] = await Promise.all([
    User.findById(userId), this.getCareerGaps(userId),
    Project.find().populate('targetSkillIds'), this.getActiveProjects(userId)
  ]);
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
