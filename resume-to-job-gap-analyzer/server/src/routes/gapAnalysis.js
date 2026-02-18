const router = require('express').Router();
const auth = require('../middlewares/auth');
const asyncHandler = require('../middlewares/asyncHandler');
const gapController = require('../controllers/gapController');

router.get('/roles', auth, asyncHandler(gapController.getJobRoles));
router.get('/:jobRoleId', auth, asyncHandler(gapController.analyzeGap));

module.exports = router;
