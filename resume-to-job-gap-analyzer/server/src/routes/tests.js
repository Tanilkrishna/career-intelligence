const router = require('express').Router();
const auth = require('../middlewares/auth');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { submitTestSchema } = require('../validators/skillSchemas');
const testController = require('../controllers/testController');

router.get('/:skillId', auth, asyncHandler(testController.getTest));
router.post('/submit', auth, validate(submitTestSchema), asyncHandler(testController.submitTest));

module.exports = router;
