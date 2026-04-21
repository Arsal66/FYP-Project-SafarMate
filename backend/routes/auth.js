const router = require('express').Router();
const ctrl   = require('../controllers/authController');
const { protect }                                              = require('../middleware/auth');
const { validate, registerRules, loginRules, otpRules, emailRules } = require('../middleware/validate');
const { registerLimiter, loginLimiter, otpLimiter, resendLimiter }  = require('../middleware/rateLimiter');

router.post('/register',   registerLimiter, registerRules, validate, ctrl.register);
router.post('/verify-otp', otpLimiter,      otpRules,      validate, ctrl.verifyOtp);
router.post('/resend-otp', resendLimiter,   emailRules,    validate, ctrl.resendOtp);
router.post('/login',      loginLimiter,    loginRules,    validate, ctrl.login);
router.post('/refresh',    ctrl.refresh);
router.post('/logout',     ctrl.logout);
router.get('/me',          protect,                                  ctrl.getMe);

module.exports = router;
