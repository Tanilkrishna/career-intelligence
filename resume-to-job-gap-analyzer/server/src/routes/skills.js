const router = require('express').Router();
const auth = require('../middlewares/auth');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { declareSkillSchema } = require('../validators/skillSchemas');
const skillController = require('../controllers/skillController');

router.get('/', auth, asyncHandler(skillController.getAllSkills));
router.post('/declare', auth, validate(declareSkillSchema), asyncHandler(skillController.declareSkill));
router.get('/user', auth, asyncHandler(skillController.getUserSkills));

module.exports = router;
