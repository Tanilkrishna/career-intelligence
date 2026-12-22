const router = require('express').Router();
const mongoose = require('mongoose');
const { z } = require('zod');
const User = require('../users/user.model');
const Job = require('../jobs/jobRequirement.model');
const UserSkill = require('./userSkill.model');
const { extract, compare } = require('./jobMatch');
const evaluate = require('./resume');

const Result = mongoose.model('AssessmentResult', new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
  resume: mongoose.Schema.Types.Mixed,
  quizzes: { type: Map, of: Number }
}));

// IDs are stable database keys, including for skills whose names contain dots.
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
  const names = job?.requiredSkills.map(item => item.skillId?.name).filter(Boolean) ?? [];
  const resume = { ...evaluate(input.data, names), skills: extract(input.data), role: names.length ? user.targetRole : null };
  await Result.updateOne({ userId }, { $set: { resume } }, { upsert: true });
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
  res.json(compare(input.data, result?.resume, scores, skills));
});

module.exports = router;
