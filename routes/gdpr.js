const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const MoodEntry = require('../models/MoodEntry');
const Assessment = require('../models/Assessment');
const CrisisEvent = require('../models/CrisisEvent');
const { protect } = require('../middleware/auth');
const logger = require('../utils/logger');

// Export user data
router.get('/export', protect, async (req, res) => {
  try {
    const userId = req.userId;

    const [user, moodEntries, assessments] = await Promise.all([
      User.findById(userId).select('-password -refreshTokens'),
      MoodEntry.find({ userId }).sort({ date: -1 }).lean(),
      Assessment.find({ userId }).sort({ completedAt: -1 }).lean()
    ]);

    const conversationStats = await Conversation.aggregate([
      { $match: { userId: require('mongoose').Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          totalSessions: { $sum: 1 },
          totalMessages: { $sum: '$stats.messageCount' },
          firstSession: { $min: '$startedAt' },
          lastSession: { $max: '$startedAt' }
        }
      }
    ]);

    const exportData = {
      exportDate: new Date().toISOString(),
      exportVersion: '1.0',
      notice: 'This export contains your personal data as stored by the Mental Health Support App. Conversation content is not stored for privacy protection.',
      profile: {
        id: user._id,
        email: user.email,
        name: user.name,
        dateOfBirth: user.dateOfBirth,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
        onboardingData: user.onboardingData,
        preferences: user.preferences,
        consentDate: user.consentDate
      },
      moodHistory: moodEntries.map(e => ({
        date: e.date,
        score: e.score,
        label: e.label,
        emotion: e.emotion,
        note: e.note,
        tags: e.tags,
        timeOfDay: e.timeOfDay
      })),
      assessments: assessments.map(a => ({
        type: a.type,
        totalScore: a.totalScore,
        severity: a.severity,
        interpretation: a.interpretation,
        completedAt: a.completedAt
      })),
      conversationStats: conversationStats[0] || {
        totalSessions: 0,
        totalMessages: 0
      },
      rights: {
        deletion: 'You can delete all your data using the DELETE /gdpr/delete endpoint',
        correction: 'You can update your profile information in account settings',
        portability: 'This export fulfills your right to data portability under GDPR Article 20'
      }
    };

    res.setHeader('Content-Disposition', `attachment; filename="mental-health-data-export-${Date.now()}.json"`);
    res.setHeader('Content-Type', 'application/json');
    res.json(exportData);

    logger.info(`Data export requested by user: ${userId}`);

  } catch (error) {
    logger.error('GDPR export error:', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

// Delete user data
router.delete('/delete', protect, async (req, res) => {
  try {
    const userId = req.userId;
    const { confirmEmail } = req.body;

    const user = await User.findById(userId);
    if (!user || confirmEmail !== user.email) {
      return res.status(400).json({
        error: 'Email confirmation required',
        message: 'Please provide your email address to confirm account deletion'
      });
    }

    await Promise.all([
      Conversation.deleteMany({ userId }),
      MoodEntry.deleteMany({ userId }),
      Assessment.deleteMany({ userId }),
      // Keep crisis records anonymized for legal/safety needs
      CrisisEvent.updateMany({ userId }, { $unset: { userId: 1 } }),
      User.findByIdAndDelete(userId)
    ]);

    logger.info(`User data deleted: ${userId}`);

    res.json({
      message: 'All your data has been permanently deleted',
      deletedAt: new Date().toISOString(),
      note: 'Crisis safety records are retained in anonymized form as required by law'
    });

  } catch (error) {
    logger.error('GDPR deletion error:', error);
    res.status(500).json({ error: 'Failed to delete data' });
  }
});

// Get stored data summary
router.get('/summary', protect, async (req, res) => {
  try {
    const userId = req.userId;

    const [moodCount, assessmentCount, conversationCount] = await Promise.all([
      MoodEntry.countDocuments({ userId }),
      Assessment.countDocuments({ userId }),
      Conversation.countDocuments({ userId })
    ]);

    res.json({
      summary: {
        moodEntries: moodCount,
        assessments: assessmentCount,
        conversationSessions: conversationCount
      },
      dataTypes: [
        { type: 'Profile', description: 'Name, email, preferences, onboarding data', stored: true },
        { type: 'Mood Entries', description: 'Daily mood scores, emotions, and optional notes', stored: moodCount > 0 },
        { type: 'Assessments', description: 'PHQ-9 and GAD-7 screening results', stored: assessmentCount > 0 },
        { type: 'Conversation Sessions', description: 'Session metadata only — no raw conversation text', stored: conversationCount > 0 },
        { type: 'Conversation Content', description: 'Raw messages are NOT stored for privacy', stored: false }
      ],
      retentionPolicy: '30 days for session data, indefinite for mood and assessment history until deletion requested',
      rights: {
        access: 'GET /gdpr/export',
        deletion: 'DELETE /gdpr/delete',
        correction: 'PUT /auth/preferences'
      }
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve data summary' });
  }
});

module.exports = router;
