const router = require('express').Router();
router.use(require('../../core/middleware/auth.middleware'));
router.use('/career', require('./routes/career'));
router.use('/skills', require('./routes/skills'));
router.use('/tests', require('./routes/tests'));
router.use('/gap-analysis', require('./routes/gapAnalysis'));
router.use('/skill-analysis', require('./routes/skillAnalysis'));
module.exports = router;
