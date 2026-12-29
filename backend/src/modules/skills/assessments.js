const router = require('express').Router();
const mongoose = require('mongoose');
const { z } = require('zod');
const User = require('../users/user.model');
const Job = require('../jobs/jobRequirement.model');
const UserSkill = require('./userSkill.model');
const { compare } = require('./jobMatch');
const evaluate = require('./resume');

const Result = mongoose.model('AssessmentResult', new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
  resume: mongoose.Schema.Types.Mixed,
  resumeHistory: [{ score: Number, role: String, at: Date, hash: String }],
  quizzes: { type: Map, of: Number }
}));

// IDs are stable database keys, including for skills whose names contain dots.
const weeklyPlan = require('./weeklyPlan');
const quizzes = {
  react: { name: 'React', questions: [
    ['Which key stays stable when a list is reordered?', ['Array index', 'Record ID', 'Random number'], 1],
    ['How should an effect unsubscribe on unmount?', ['Return a cleanup function', 'Call useMemo', 'Change the key'], 0],
    ['Which update uses the latest queued state?', ['count++', 'setCount(count + 1)', 'setCount(n => n + 1)'], 2]
  ] },
  node: { name: 'Node.js', questions: [
    ['Which operation blocks the event loop?', ['fs.promises.readFile', 'setTimeout', 'fs.readFileSync'], 2],
    ['Where can CPU-heavy JavaScript run off the main thread?', ['Worker thread', 'Promise executor', 'process.nextTick'], 0],
    ['When write() returns false, which event signals you can resume?', ['finish', 'drain', 'close'], 1]
  ] },
  typescript: { name: 'TypeScript', questions: [
    ['Which type requires narrowing before property access?', ['any', 'unknown', 'never[]'], 1],
    ['Which utility makes all properties optional?', ['Partial<T>', 'Required<T>', 'Pick<T, K>'], 0],
    ['What does a type assertion do at runtime?', ['Validates the value', 'Converts the value', 'Nothing'], 2]
  ] },
  javascript: { name: 'JavaScript', questions: [
    ['Which comparison avoids type coercion?', ['==', '=', '==='], 2],
    ['What does an async function return?', ['A Promise', 'A generator', 'A timer'], 0],
    ['Which array method returns a new array of matching items?', ['find', 'filter', 'push'], 1]
  ] },
  express: { name: 'Express', questions: [
    ['Which middleware parses JSON request bodies?', ['express.static()', 'express.json()', 'express.text()'], 1],
    ['Where is the id from /users/:id stored?', ['req.params.id', 'req.body.id', 'req.query.id'], 0],
    ['How many arguments identify error middleware?', ['Two', 'Three', 'Four'], 2]
  ] },
  mongo: { name: 'MongoDB', questions: [
    ['Which operator increments a counter atomically?', ['$set', '$inc', '$push'], 1],
    ['Which index enforces distinct email addresses?', ['Text', 'Sparse alone', 'Unique'], 2],
    ['Which stage filters documents in a pipeline?', ['$match', '$project', '$sort'], 0]
  ] }
};

router.get('/', async (req, res) => {
  const userId = req.user.id;
  const [result, skills] = await Promise.all([
    Result.findOne({ userId }).lean(),
    UserSkill.find({ userId }).populate('skillId', 'name').lean()
  ]);
  res.json({
    resume: result?.resume,
    resumeHistory: result?.resumeHistory?.map(({ score, role, at }) => ({ score, role, at })) || [],
    quizzes: Object.entries(quizzes).map(([id, quiz]) => ({
      id, name: quiz.name, score: result?.quizzes?.[id],
      github: skills.find(s => s.skillId?.name === quiz.name)?.score,
      questions: quiz.questions.map(([prompt, options]) => ({ prompt, options }))
    }))
  });
});

router.post('/resume', async (req, res) => {
  const input = z.string().trim().min(100).max(15000).safeParse(req.body?.text);
  if (!input.success) return res.status(400).json({ message: 'Enter 100 to 15,000 characters.' });
  const userId = req.user.id;
  const user = await User.findById(userId).select('targetRole');
  if (!user) return res.sendStatus(404);
  const job = user.targetRole && await Job.findOne({ role: user.targetRole })
    .populate('requiredSkills.skillId', 'name');
  const Profile = require('../readiness/models/CareerProfile');
  const profile = await Profile.findOne({ userId }).populate({
    path: 'targetRoleId', populate: { path: 'requiredSkills.skillId', select: 'name' }
  });
  const names = [...new Set([...(job?.requiredSkills || []), ...(profile?.targetRoleId?.requiredSkills || [])]
    .map(item => item.skillId?.name).filter(Boolean))];
  const resume = { ...evaluate(input.data, names), role: names.length ? user.targetRole : null };
  const hash = evaluate.computeResumeHash(input.data, resume.role, names);
  await Result.updateOne({ userId }, { $set: { resume } }, { upsert: true });
  await Result.updateOne({ userId, $expr: { $ne: [{ $arrayElemAt: ['$resumeHistory.hash', -1] }, hash] } }, {
    $push: { resumeHistory: { $each: [{ hash, score: resume.finalScore, role: resume.role, at: new Date() }], $slice: -30 } }
  });
  await Profile.updateOne({ userId }, { $set: {
    ...resume.scores, resumeQualityComposite: resume.finalScore, finalResumeScore: resume.finalScore,
    detectedSkills: resume.skills, improvementSuggestions: resume.suggestions, evaluatedAt: new Date()
  } }, { upsert: true });
  await require('../readiness/sync').refresh(userId);
  res.json(resume);
});

router.post('/quiz/:id', async (req, res) => {
  const { id } = req.params;
  if (!Object.hasOwn(quizzes, id)) return res.sendStatus(404);
  const { questions } = quizzes[id];
  const answers = req.body?.answers;
  if (!Array.isArray(answers) || answers.length !== questions.length ||
      answers.some((a, i) => !Number.isInteger(a) || a < 0 || a >= questions[i][1].length)) {
    return res.status(400).json({ message: 'Choose one option for each question.' });
  }
  const correct = questions.map((q, i) => q[2] === answers[i]);
  const score = Math.round(100 * correct.filter(Boolean).length / questions.length);
  await Result.updateOne({ userId: req.user.id }, { $set: { ['quizzes.' + id]: score } }, { upsert: true });
  res.json({ score, correct });
});

router.delete('/', async (req, res) => {
  const userId = req.user.id;
  await Result.deleteOne({ userId });
  await UserSkill.updateMany({ userId }, { $unset: {
    claimedLevel: 1, verifiedLevel: 1, topicScores: 1, lastTestedAt: 1, pendingQuestions: 1,
    pendingLevel: 1, resumeMentioned: 1, resumeMentionedAt: 1
  } });
  const fields = ['resumeQualityComposite','finalResumeScore','detectedSkills','improvementSuggestions',
    'evaluatedAt','atsScore','structureScore','keywordScore','formattingScore','sectionScore','skillMatchScore',
    'experienceScore','impactScore','projectScore','consistencyScore','missingSections','readinessSnapshots'];
  await require('../readiness/models/CareerProfile').updateOne({ userId },
    { $unset: Object.fromEntries(fields.map(key => [key, 1])) });
  await require('../readiness/sync').refresh(userId);
  res.sendStatus(204);
});

router.post('/match', async (req, res) => {
  const input = z.string().trim().min(3).max(15000).safeParse(req.body?.text);
  if (!input.success) return res.status(400).json({ message: 'Enter 3 to 15,000 characters.' });
  const userId = req.user.id;
  const [result, skills] = await Promise.all([
    Result.findOne({ userId }).lean(),
    UserSkill.find({ userId }).populate('skillId', 'name').lean()
  ]);
  const scores = Object.fromEntries(Object.entries(quizzes).map(([id, quiz]) =>
    [quiz.name, result?.quizzes?.[id]]));
  const omitted = z.array(z.string().max(50)).max(50).default([]).safeParse(req.body?.excludeCode);
  if (!omitted.success) return res.status(400).json({ message: 'Invalid exclusions.' });
  const report = compare(input.data, result?.resume, scores, skills, omitted.data);
  const user = await User.findById(userId).select('dailyTime');
  if (req.body.companyContext) {
    const context = z.object({ company: z.string().trim().min(1).max(85), role: z.string().max(110) })
      .safeParse(req.body.companyContext);
    if (!context.success) return res.status(400).json({ message: 'Invalid company context.' });
    const { prepare } = require('../intelligence/preparation');
    const preparation = await prepare({ ...context.data, text: input.data, projects: [], gaps: report.rows,
      posting: { skills: report.rows, responsibilities: [] }, minutes: user?.dailyTime });
    return res.json({ ...report, preparation, plan: preparation.plan });
  }
  res.json({ ...report, plan: weeklyPlan(report.rows, user?.dailyTime) });
});

module.exports = router;
