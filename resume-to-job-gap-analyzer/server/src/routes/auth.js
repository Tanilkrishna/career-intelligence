const router = require('express').Router();
const auth = require('../middlewares/auth');
const asyncHandler = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { registerSchema, loginSchema } = require('../validators/authSchemas');
const authController = require('../controllers/authController');

router.post('/register', validate(registerSchema), asyncHandler(authController.register));
router.post('/login', validate(loginSchema), asyncHandler(authController.login));
router.get('/me', auth, asyncHandler(authController.me));
router.put('/profile', auth, asyncHandler(authController.updateProfile));

module.exports = router;
