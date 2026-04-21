const mongoose = require('mongoose');

const otpVerificationSchema = new mongoose.Schema({
  email:            { type: String, required: true, lowercase: true, index: true },
  otpHash:          { type: String, required: true },
  expiresAt:        { type: Date,   required: true, index: { expires: 0 } },
  attempts:         { type: Number, default: 0 },
  resendCount:      { type: Number, default: 0 },
  resendWindowStart:{ type: Date,   default: Date.now },
  createdAt:        { type: Date,   default: Date.now },
});

module.exports = mongoose.model('OtpVerification', otpVerificationSchema);
