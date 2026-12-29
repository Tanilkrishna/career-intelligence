const router = require('express').Router();
const validate = require('../validate');
const { declareSkillSchema } = require('../validators/skillSchemas');
const skillController = require('../controllers/skillController');

router.get('/', skillController.getAllSkills);
router.post('/declare', validate(declareSkillSchema), skillController.declareSkill);
router.get('/user', skillController.getUserSkills);

module.exports = router;
