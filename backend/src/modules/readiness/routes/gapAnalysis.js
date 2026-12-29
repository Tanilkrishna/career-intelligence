const router = require('express').Router();
const gapController = require('../controllers/gapController');

router.get('/roles', gapController.getJobRoles);
router.get('/:jobRoleId', gapController.analyzeGap);

module.exports = router;
