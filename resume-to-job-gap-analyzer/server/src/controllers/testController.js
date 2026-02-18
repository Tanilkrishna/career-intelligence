const mongoose = require('mongoose');
const Question = require('../models/Question');
const UserSkill = require('../models/UserSkill');
const Skill = require('../models/Skill');

exports.getTest = async (req, res) => {
  const { skillId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(skillId)) {
    return res.status(400).json({ message: 'Invalid skillId' });
  }

  const userSkill = await UserSkill.findOne({ userId: req.user.id, skillId });
  if (!userSkill) {
    return res.status(404).json({ message: 'Skill not declared yet' });
  }

  const skill = await Skill.findById(skillId).lean();

  const questions = await Question.find({
    skillId,
    level: userSkill.claimedLevel,
  })
    .select('-correctAnswer')
    .lean();

  const seen = new Set();
  const unique = questions.filter((q) => {
    if (seen.has(q.text)) return false;
    seen.add(q.text);
    return true;
  });

  for (let i = unique.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [unique[i], unique[j]] = [unique[j], unique[i]];
  }

  const shuffled = unique.slice(0, 10);

  res.json({
    skillId,
    skillName: skill ? skill.name : '',
    level: userSkill.claimedLevel,
    questions: shuffled,
  });
};

exports.submitTest = async (req, res) => {
  const { skillId, answers } = req.body;

  const questionIds = answers.map((a) => a.questionId);
  const questions = await Question.find({ _id: { $in: questionIds } }).lean();

  const questionMap = {};
  for (const q of questions) {
    questionMap[q._id.toString()] = q;
  }

  let correctCount = 0;
  const topicCorrect = {};
  const topicTotal = {};

  for (const answer of answers) {
    const question = questionMap[answer.questionId];
    if (!question) continue;

    const topic = question.topic;
    topicTotal[topic] = (topicTotal[topic] || 0) + 1;

    if (answer.selectedAnswer === question.correctAnswer) {
      correctCount++;
      topicCorrect[topic] = (topicCorrect[topic] || 0) + 1;
    }
  }

  const totalQuestions = answers.length;
  const overallScore = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const topicScores = {};
  for (const topic of Object.keys(topicTotal)) {
    const correct = topicCorrect[topic] || 0;
    topicScores[topic] = Math.round((correct / topicTotal[topic]) * 100);
  }

  const userSkill = await UserSkill.findOne({ userId: req.user.id, skillId });
  const claimedLevel = userSkill ? userSkill.claimedLevel : 'beginner';

  let verifiedLevel;
  if (overallScore >= 80) {
    verifiedLevel = claimedLevel;
  } else if (overallScore >= 60) {
    if (claimedLevel === 'advanced') verifiedLevel = 'intermediate';
    else if (claimedLevel === 'intermediate') verifiedLevel = 'beginner';
    else verifiedLevel = 'beginner';
  } else {
    verifiedLevel = 'beginner';
  }

  await UserSkill.findOneAndUpdate(
    { userId: req.user.id, skillId },
    {
      verifiedLevel,
      topicScores,
      lastTestedAt: new Date(),
      $setOnInsert: { claimedLevel: claimedLevel },
    },
    { upsert: true }
  );

  res.json({ skillId, overallScore, topicScores, verifiedLevel, totalQuestions, correctCount });
};
