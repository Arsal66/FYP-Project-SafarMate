const { verifyAccessToken } = require('../utils/tokens');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer '))
      return res.status(401).json({ success: false, message: 'No token provided' });

    const decoded = verifyAccessToken(header.split(' ')[1]);
    const user    = await User.findById(decoded.id);

    if (!user)                      return res.status(401).json({ success: false, message: 'User not found' });
    if (user.status !== 'active')   return res.status(403).json({ success: false, message: 'Account inactive' });
    if (user.changedPasswordAfter(decoded.iat))
      return res.status(401).json({ success: false, message: 'Password changed — please log in again' });

    req.user = user;
    next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    res.status(401).json({ success: false, message: msg });
  }
};

const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role))
    return res.status(403).json({ success: false, message: `Requires role: ${roles.join(' or ')}` });
  next();
};

module.exports = { protect, restrictTo };
