const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const RefreshToken = require('../models/RefreshToken');

const signAccessToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });

const createRefreshToken = async (userId, req) => {
  const token     = crypto.randomBytes(64).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await RefreshToken.create({
    userId, token, expiresAt,
    userAgent: req.headers['user-agent'] || '',
    ipAddress: req.ip,
  });
  return token;
};

const setRefreshCookie = (res, token) =>
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge:   7 * 24 * 60 * 60 * 1000,
    path:     '/api/auth/refresh',
  });

const clearRefreshCookie = (res) =>
  res.cookie('refreshToken', '', {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge:   0,
    path:     '/api/auth/refresh',
  });

const verifyAccessToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

module.exports = { signAccessToken, createRefreshToken, setRefreshCookie, clearRefreshCookie, verifyAccessToken };
