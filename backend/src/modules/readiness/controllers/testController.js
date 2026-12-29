const mongoose = require('mongoose');
const Question = require('../models/Question');
const UserSkill = require('../../skills/userSkill.model');
const Skill = require('../../skills/skill.model');

exports.getTest = async (req, res) => {
  const { skillId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(skillId)) {
    return res.status(400).json({ message: 'Invalid skillId' });
  }

  const userSkill = await UserSkill.findOne({ userId: req.user.id, skillId });
  if (!userSkill?.claimedLevel) {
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
  const assignment = await UserSkill.updateOne(
    { _id: userSkill._id, claimedLevel: userSkill.claimedLevel },
    { $set: { pendingQuestions: shuffled.map(q => String(q._id)), pendingLevel: userSkill.claimedLevel } }
  );
  if (!assignment.matchedCount) return res.status(409).json({ message: 'Level changed. Reload the test.' });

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
  if (!mongoose.Types.ObjectId.isValid(skillId) || new Set(questionIds).size !== answers.length) {
    return res.status(400).json({ message: 'Invalid skill or duplicate answers.' });
  }
  const userSkill = await UserSkill.findOne({ userId: req.user.id, skillId })
    .select('+pendingQuestions +pendingLevel');
  if (!userSkill?.pendingQuestions || userSkill.pendingLevel !== userSkill.claimedLevel ||
      userSkill.pendingQuestions.length !== answers.length ||
      !questionIds.every(id => userSkill.pendingQuestions.includes(id))) {
    return res.status(409).json({ message: 'Complete the latest assigned test for this skill.' });
  }
  const claimedLevel = userSkill.claimedLevel;
  const questions = await Question.find({ skillId, level: claimedLevel, _id: { $in: questionIds } }).lean();
  if (questions.length !== answers.length) {
    return res.status(409).json({ message: 'Questions changed. Reload the test.' });
  }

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

  let verifiedLevel = 'unverified';
  if (overallScore >= 80) verifiedLevel = claimedLevel;
  else if (overallScore >= 60) verifiedLevel = claimedLevel === 'advanced' ? 'intermediate' : 'beginner';

  // Consume the exact assignment once, even with concurrent submissions.
  const result = await UserSkill.updateOne(
    { _id: userSkill._id, claimedLevel, pendingLevel: claimedLevel, pendingQuestions: userSkill.pendingQuestions },
    { $set: { verifiedLevel, topicScores, lastTestedAt: new Date() },
      $unset: { pendingQuestions: 1, pendingLevel: 1 } }
  );
  if (!result.matchedCount) return res.status(409).json({ message: 'Test already submitted or replaced.' });

  await require('../sync').refresh(req.user.id);
  res.json({ skillId, overallScore, topicScores, verifiedLevel, totalQuestions, correctCount });
};
