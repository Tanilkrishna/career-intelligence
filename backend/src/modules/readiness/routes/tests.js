const router = require('express').Router();
const validate = require('../validate');
const { submitTestSchema } = require('../validators/skillSchemas');
const testController = require('../controllers/testController');

router.get('/:skillId', testController.getTest);
router.post('/submit', validate(submitTestSchema), testController.submitTest);

module.exports = router;
