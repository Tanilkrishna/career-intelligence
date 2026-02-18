const router = require('express').Router();
const multer = require('multer');
const auth = require('../middlewares/auth');
const { resumeEvalLimiter } = require('../middlewares/rateLimit');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { evaluateSchema } = require('../validators/resumeEvalSchemas');
const resumeEvalController = require('../controllers/resumeEvalController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  },
});

function validateTextInput(req, res, next) {
  if (!req.file) return validate(evaluateSchema)(req, res, next);
  next();
}

router.post('/evaluate', auth, resumeEvalLimiter, upload.single('resume'), validateTextInput, asyncHandler(resumeEvalController.evaluate));
router.get('/latest', auth, asyncHandler(resumeEvalController.getLatest));
router.get('/history', auth, asyncHandler(resumeEvalController.getHistory));
router.get('/:id', auth, asyncHandler(resumeEvalController.getById));

module.exports = router;
