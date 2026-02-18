const router = require('express').Router();
const auth = require('../middlewares/auth');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { skillAnalysisSchema } = require('../validators/skillSchemas');
const skillAnalysisController = require('../controllers/skillAnalysisController');

router.post('/', auth, validate(skillAnalysisSchema), asyncHandler(skillAnalysisController.submitSkillAnalysis));

module.exports = router;
