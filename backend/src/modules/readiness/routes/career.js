const router = require('express').Router();
const validate = require('../validate');
const { upsertProfileSchema, updateProgressSchema } = require('../validators/careerSchemas');
const careerController = require('../controllers/careerController');

router.post('/profile', validate(upsertProfileSchema), careerController.upsertProfile);
router.get('/profile', careerController.getProfile);
router.get('/roadmap', careerController.getRoadmap);
router.get('/readiness', careerController.getReadiness);
router.post('/progress', validate(updateProgressSchema), careerController.updateProgress);
router.get('/progress', careerController.getProgress);

module.exports = router;
