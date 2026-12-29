const router = require('express').Router();
const validate = require('../validate');
const { skillAnalysisSchema } = require('../validators/skillSchemas');
const skillAnalysisController = require('../controllers/skillAnalysisController');

router.post('/', validate(skillAnalysisSchema), skillAnalysisController.submitSkillAnalysis);

module.exports = router;
