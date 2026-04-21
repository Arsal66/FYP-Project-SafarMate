const crypto  = require('crypto');
const bcrypt  = require('bcryptjs');
const OtpVerification = require('../models/OtpVerification');

const EXPIRES_MIN    = parseInt(process.env.OTP_EXPIRES_MINUTES)       || 10;
const MAX_ATTEMPTS   = parseInt(process.env.OTP_MAX_ATTEMPTS)           || 3;
const MAX_RESENDS    = parseInt(process.env.OTP_MAX_RESENDS)            || 3;
const RESEND_WINDOW  = parseInt(process.env.OTP_RESEND_WINDOW_MINUTES)  || 30;

const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

const storeOtp = async (email, plainOtp, existing = null) => {
  const otpHash   = await bcrypt.hash(plainOtp, 10);
  const expiresAt = new Date(Date.now() + EXPIRES_MIN * 60 * 1000);
  if (existing) {
    existing.otpHash    = otpHash;
    existing.expiresAt  = expiresAt;
    existing.attempts   = 0;
    existing.resendCount += 1;
    return existing.save();
  }
  return OtpVerification.create({ email, otpHash, expiresAt });
};

const verifyOtp = async (email, plainOtp) => {
  const record = await OtpVerification.findOne({ email });
  if (!record)                          return { valid: false, reason: 'NOT_FOUND' };
  if (record.expiresAt < new Date())    { await record.deleteOne(); return { valid: false, reason: 'EXPIRED' }; }
  if (record.attempts >= MAX_ATTEMPTS)  { await record.deleteOne(); return { valid: false, reason: 'MAX_ATTEMPTS' }; }

  const match = await bcrypt.compare(plainOtp, record.otpHash);
  if (!match) {
    record.attempts += 1;
    await record.save();
    return { valid: false, reason: 'WRONG_OTP', attemptsRemaining: MAX_ATTEMPTS - record.attempts };
  }
  await record.deleteOne();
  return { valid: true };
};

const checkResendAllowed = async (email) => {
  const record = await OtpVerification.findOne({ email });
  if (!record) return { allowed: true, record: null };

  const windowMs     = RESEND_WINDOW * 60 * 1000;
  const withinWindow = Date.now() - record.resendWindowStart.getTime() < windowMs;

  if (withinWindow && record.resendCount >= MAX_RESENDS) {
    const retryAfterMs = windowMs - (Date.now() - record.resendWindowStart.getTime());
    return { allowed: false, retryAfterMs, record };
  }
  if (!withinWindow) {
    record.resendCount        = 0;
    record.resendWindowStart  = new Date();
    await record.save();
  }
  return { allowed: true, record };
};

module.exports = { generateOtp, storeOtp, verifyOtp, checkResendAllowed };
