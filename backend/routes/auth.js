const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register trader (instant) or LSP (pending approval)
router.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['trader', 'lsp']).withMessage('Role must be trader or lsp')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: errors.array().map(e => e.msg).join(', ') } });
    }

    const { name, email, password, role, phone, companyDetails, transportModes, fleetDetails } = req.body;

    // Check existing user
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ success: false, error: { code: 'EMAIL_EXISTS', message: 'Email already registered.' } });
    }

    const userData = { name, email, password, role, phone };

    // LSP requires company details
    if (role === 'lsp') {
      userData.companyDetails = companyDetails;
      userData.transportModes = transportModes;
      userData.fleetDetails = fleetDetails;
      // status will auto-set to 'pending' via pre-save hook
    }

    const user = await User.create(userData);

    // Generate OTP (mock)
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

    res.status(201).json({
      success: true,
      data: {
        user,
        token,
        otp, // included for dev/testing — remove in production
        message: role === 'lsp'
          ? 'LSP application submitted. Await admin approval.'
          : 'Registration successful.'
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/auth/login
router.post('/login', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: errors.array().map(e => e.msg).join(', ') } });
    }

    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({ success: false, error: { code: 'ACCOUNT_REJECTED', message: 'Your account application was rejected.' } });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

    res.json({ success: true, data: { user, token } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

// @route   POST /api/auth/verify-otp
router.post('/verify-otp', [
  body('email').isEmail(),
  body('otp').isLength({ min: 6, max: 6 })
], async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user || user.otp !== otp || user.otpExpiry < new Date()) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_OTP', message: 'Invalid or expired OTP.' } });
    }

    user.emailVerified = true;
    user.otp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    res.json({ success: true, data: { message: 'Email verified successfully.' } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
