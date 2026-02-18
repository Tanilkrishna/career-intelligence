const router = require('express').Router();
const auth = require('../middlewares/auth');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { upsertProfileSchema, updateProgressSchema } = require('../validators/careerSchemas');
const careerController = require('../controllers/careerController');

router.post('/profile', auth, validate(upsertProfileSchema), asyncHandler(careerController.upsertProfile));
router.get('/profile', auth, asyncHandler(careerController.getProfile));
router.get('/roadmap', auth, asyncHandler(careerController.getRoadmap));
router.get('/readiness', auth, asyncHandler(careerController.getReadiness));
router.post('/progress', auth, validate(updateProgressSchema), asyncHandler(careerController.updateProgress));
router.get('/progress', auth, asyncHandler(careerController.getProgress));

module.exports = router;
