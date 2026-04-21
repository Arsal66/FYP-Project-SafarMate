const rateLimit = require('express-rate-limit');

const make = (windowMin, max, message) =>
  rateLimit({
    windowMs: windowMin * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders:   false,
    keyGenerator: (req) => `${req.ip}:${req.body?.email || ''}`,
    handler: (_req, res) => res.status(429).json({ success: false, message }),
  });

module.exports = {
  globalLimiter:   rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false }),
  registerLimiter: make(15, 5,  'Too many registrations. Try again in 15 minutes.'),
  loginLimiter:    make(15, 5,  'Too many login attempts. Try again in 15 minutes.'),
  otpLimiter:      make(10, 5,  'Too many OTP attempts. Request a new code.'),
  resendLimiter:   make(30, 3,  'Too many resend requests. Please wait.'),
};
