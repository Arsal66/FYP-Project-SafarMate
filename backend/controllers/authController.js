const bcrypt       = require('bcryptjs');
const User         = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const { generateOtp, storeOtp, verifyOtp, checkResendAllowed } = require('../utils/otp');
const { signAccessToken, createRefreshToken, setRefreshCookie, clearRefreshCookie } = require('../utils/tokens');
const { sendOtpEmail } = require('../services/emailService');

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing?.status === 'active')
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    if (existing?.status === 'pending') await existing.deleteOne();

    await User.create({ fullName, email, password, status: 'pending' });

    const otp = generateOtp();
    await storeOtp(email, otp);
    await sendOtpEmail(email, otp);

    return res.status(201).json({
      success: true,
      message: `Verification code sent to ${email}. Please check your inbox.`,
    });
  } catch (err) {
    console.error('[register]', err);
    res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
  }
};

// POST /api/auth/verify-otp
exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const result = await verifyOtp(email, otp);

    if (!result.valid) {
      const map = {
        NOT_FOUND:    [404, 'No verification request found for this email.'],
        EXPIRED:      [410, 'Code has expired. Please request a new one.'],
        MAX_ATTEMPTS: [429, 'Too many attempts. Please request a new code.'],
        WRONG_OTP:    [401, `Invalid code. ${result.attemptsRemaining} attempt(s) remaining.`],
      };
      const [status, message] = map[result.reason] || [400, 'Verification failed.'];
      return res.status(status).json({ success: false, message });
    }

    const user = await User.findOneAndUpdate(
      { email, status: 'pending' },
      { status: 'active' },
      { new: true }
    );
    if (!user)
      return res.status(404).json({ success: false, message: 'User not found or already active.' });

    const accessToken  = signAccessToken({ id: user._id, role: user.role });
    const refreshToken = await createRefreshToken(user._id, req);
    setRefreshCookie(res, refreshToken);

    res.status(200).json({ success: true, message: 'Account activated!', accessToken, user: user.toSafeObject() });
  } catch (err) {
    console.error('[verifyOtp]', err);
    res.status(500).json({ success: false, message: 'Verification failed.' });
  }
};

// POST /api/auth/resend-otp
exports.resendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always return 200 to prevent user enumeration
    if (!user || user.status === 'active') {
      return res.status(200).json({ success: true, message: 'If eligible, a new code has been sent.' });
    }

    const { allowed, retryAfterMs, record } = await checkResendAllowed(email);
    if (!allowed) {
      const minutes = Math.ceil(retryAfterMs / 60000);
      return res.status(429).json({ success: false, message: `Resend limit reached. Try again in ${minutes} min.` });
    }

    const otp = generateOtp();
    await storeOtp(email, otp, record);
    await sendOtpEmail(email, otp);

    res.status(200).json({ success: true, message: 'New verification code sent.' });
  } catch (err) {
    console.error('[resendOtp]', err);
    res.status(500).json({ success: false, message: 'Failed to resend code.' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    // Constant-time comparison to prevent timing-based enumeration
    const dummy     = '$2a$12$aaaaaaaaaaaaaaaaaaaaaeiIRsMKUrMdlUwRBBPMsONT7sMTyCelG';
    const isMatch   = user ? await user.comparePassword(password) : await bcrypt.compare(password, dummy);

    if (!user || !isMatch)
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    if (user.status === 'pending')
      return res.status(403).json({ success: false, message: 'Account not verified. Check your email for the OTP.' });
    if (user.status === 'suspended')
      return res.status(403).json({ success: false, message: 'Your account has been suspended.' });

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const accessToken  = signAccessToken({ id: user._id, role: user.role });
    const refreshToken = await createRefreshToken(user._id, req);
    setRefreshCookie(res, refreshToken);

    res.status(200).json({ success: true, message: 'Login successful.', accessToken, user: user.toSafeObject() });
  } catch (err) {
    console.error('[login]', err);
    res.status(500).json({ success: false, message: 'Login failed.' });
  }
};

// POST /api/auth/refresh
exports.refresh = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) return res.status(401).json({ success: false, message: 'No refresh token.' });

    const record = await RefreshToken.findOne({ token });
    if (!record || record.expiresAt < new Date()) {
      clearRefreshCookie(res);
      return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }

    const user = await User.findById(record.userId);
    if (!user || user.status !== 'active') {
      await record.deleteOne(); clearRefreshCookie(res);
      return res.status(401).json({ success: false, message: 'User not found.' });
    }

    // Rotate refresh token
    await record.deleteOne();
    const newRefresh  = await createRefreshToken(user._id, req);
    const accessToken = signAccessToken({ id: user._id, role: user.role });
    setRefreshCookie(res, newRefresh);

    res.status(200).json({ success: true, accessToken });
  } catch (err) {
    console.error('[refresh]', err);
    res.status(500).json({ success: false, message: 'Token refresh failed.' });
  }
};

// POST /api/auth/logout
exports.logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (token) await RefreshToken.deleteOne({ token });
    clearRefreshCookie(res);
    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    console.error('[logout]', err);
    res.status(500).json({ success: false, message: 'Logout failed.' });
  }
};

// GET /api/auth/me  (protected)
exports.getMe = (req, res) =>
  res.status(200).json({ success: true, user: req.user.toSafeObject() });
