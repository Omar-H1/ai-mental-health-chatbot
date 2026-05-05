const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, generateAccessToken, generateRefreshToken, JWT_SECRET } = require('../middleware/auth');
const logger = require('../utils/logger');

// Validation rules
const registerValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain uppercase, lowercase, and number'),
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('dateOfBirth').optional().isISO8601().withMessage('Invalid date format'),
  body('consentGiven').equals('true').withMessage('You must accept the terms to register'),
  body('termsAccepted').equals('true').withMessage('You must accept the terms of service')
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required')
];

/* Register user */
router.post('/register', registerValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password, name, dateOfBirth, consentGiven, termsAccepted } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    let age = null;
    let isMinor = false;
    if (dateOfBirth) {
      const dob = new Date(dateOfBirth);
      const today = new Date();
      age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
      if (age < 13) {
        return res.status(400).json({ error: 'You must be at least 13 years old to use this service' });
      }
      isMinor = age < 18;
    }

    const user = new User({
      email,
      password,
      name,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      age,
      isMinor,
      consentGiven: consentGiven === 'true' || consentGiven === true,
      consentDate: new Date(),
      termsAccepted: termsAccepted === 'true' || termsAccepted === true
    });

    await user.save();

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshTokens = [refreshToken];
    user.lastLogin = new Date();
    await user.save();

    logger.info(`New user registered: ${user._id}`);

    res.status(201).json({
      message: 'Account created successfully',
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        isMinor: user.isMinor,
        onboardingCompleted: user.onboardingCompleted,
        preferences: user.preferences
      },
      accessToken,
      refreshToken
    });

  } catch (error) {
    logger.error('Registration error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

/* Login user */
router.post('/login', loginValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(401).json({ error: 'Account is deactivated. Please contact support.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshTokens = [...(user.refreshTokens || []).slice(-4), refreshToken];
    user.lastLogin = new Date();
    await user.save();

    logger.info(`User logged in: ${user._id}`);

    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        isMinor: user.isMinor,
        onboardingCompleted: user.onboardingCompleted,
        consentGiven: user.consentGiven,
        preferences: user.preferences
      },
      accessToken,
      refreshToken
    });

  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

/* Refresh token */
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token required' });
    }

    const decoded = jwt.verify(refreshToken, JWT_SECRET);
    if (decoded.type !== 'refresh') {
      return res.status(401).json({ error: 'Invalid token type' });
    }

    const user = await User.findById(decoded.userId);
    if (!user || !user.refreshTokens.includes(refreshToken)) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const newAccessToken = generateAccessToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);

    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
    user.refreshTokens.push(newRefreshToken);
    await user.save();

    res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Refresh token expired. Please log in again.' });
    }
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

/* Logout user */
router.post('/logout', protect, async (req, res) => {
  try {
    const { refreshToken } = req.body;
    const user = await User.findById(req.userId);
    if (user && refreshToken) {
      user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
      await user.save();
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Logout failed' });
  }
});

/* Get current user */
router.get('/me', protect, async (req, res) => {
  res.json({ user: req.user });
});

/* Complete onboarding */
router.put('/onboarding', protect, [
  body('primaryConcerns').isArray().withMessage('Primary concerns must be an array'),
  body('supportStyle').isIn(['listening', 'advice', 'both']).withMessage('Invalid support style'),
  body('goals').isArray().withMessage('Goals must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }

    const { primaryConcerns, supportStyle, previousTherapy, currentlyInTherapy, goals } = req.body;

    const user = await User.findById(req.userId);
    user.onboardingData = { primaryConcerns, supportStyle, previousTherapy, currentlyInTherapy, goals };
    user.onboardingCompleted = true;
    await user.save();

    res.json({ message: 'Onboarding completed', user });
  } catch (error) {
    logger.error('Onboarding error:', error);
    res.status(500).json({ error: 'Failed to save onboarding data' });
  }
});

/* Update preferences */
router.put('/preferences', protect, async (req, res) => {
  try {
    const { darkMode, language, notifications, dailyCheckIn } = req.body;
    const user = await User.findById(req.userId);

    if (darkMode !== undefined) user.preferences.darkMode = darkMode;
    if (language !== undefined) user.preferences.language = language;
    if (notifications !== undefined) user.preferences.notifications = notifications;
    if (dailyCheckIn !== undefined) user.preferences.dailyCheckIn = dailyCheckIn;

    await user.save();
    res.json({ message: 'Preferences updated', preferences: user.preferences });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

module.exports = router;
