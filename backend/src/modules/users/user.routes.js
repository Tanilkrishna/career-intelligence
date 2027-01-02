const express = require('express');
const userController = require('./user.controller');

const router = express.Router();

// Mounted behind the server's authentication middleware.
router.use('/me/tracker', require('./tracker'));
router.delete('/me/scans', async (req, res) => {
  const Job = require('../jobs/analysisJob.model');
  const Skill = require('../skills/userSkill.model');
  const Score = require('./careerScore.model');
  const userId = req.user.id;
  if (await Job.exists({ userId, status: { $in: ['queued', 'running'] } })) {
    return res.status(409).json({ message: 'Wait for your scan to finish before clearing data.' });
  }
  // Keep non-GitHub evidence, including practice challenges.
  const sources = ['github', 'dependency', 'code_patterns'];
  await Skill.updateMany({ userId, 'evidence.source': { $in: sources } }, {
    $pull: { evidence: { source: { $in: sources } } },
    $set: { score: null, confidence: null }, $inc: { __v: 1 }
  });
  await Score.deleteMany({ userId });
  await Job.deleteMany({ userId, status: { $in: ['completed', 'failed'] } });
  res.sendStatus(204);
});
router.get('/me', userController.getMe);
router.put('/me/onboarding', userController.updateOnboarding);
router.get('/profile/:username', userController.getPublicProfile);

module.exports = router;
