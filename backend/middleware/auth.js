const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT token
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ success: false, error: { code: 'NO_TOKEN', message: 'Access denied. No token provided.' } });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, error: { code: 'USER_NOT_FOUND', message: 'Token is valid but user no longer exists.' } });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ success: false, error: { code: 'ACCOUNT_SUSPENDED', message: 'Your account has been suspended.' } });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, error: { code: 'TOKEN_EXPIRED', message: 'Token has expired.' } });
    }
    res.status(401).json({ success: false, error: { code: 'INVALID_TOKEN', message: 'Invalid token.' } });
  }
};

// Role-based access control
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: `Role '${req.user.role}' is not authorized to access this resource.` }
      });
    }
    next();
  };
};

// Check LSP approval status
const requireApprovedLSP = (req, res, next) => {
  if (req.user.role === 'lsp' && req.user.status !== 'active') {
    return res.status(403).json({
      success: false,
      error: { code: 'LSP_NOT_APPROVED', message: 'Your LSP application is still pending approval.' }
    });
  }
  next();
};

module.exports = { auth, authorize, requireApprovedLSP };
