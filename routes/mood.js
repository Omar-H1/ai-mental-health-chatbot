const express = require('express');
const router = express.Router();
const { body, query, validationResult } = require('express-validator');
const MoodEntry = require('../models/MoodEntry');
const { protect } = require('../middleware/auth');
const logger = require('../utils/logger');

const MOOD_LABELS = ['terrible', 'very_bad', 'bad', 'poor', 'okay', 'fine', 'good', 'great', 'excellent', 'amazing'];
const EMOTIONS = ['anxious', 'depressed', 'stressed', 'angry', 'neutral', 'calm', 'happy', 'hopeful', 'grateful', 'other'];
const TAGS = ['work', 'relationships', 'health', 'sleep', 'exercise', 'social', 'family', 'finances', 'other'];
const TIME_OF_DAY = ['morning', 'afternoon', 'evening', 'night'];

// Log mood entry
router.post('/', protect, [
  body('score').isInt({ min: 1, max: 10 }).withMessage('Score must be between 1 and 10'),
  body('label').isIn(MOOD_LABELS).withMessage('Invalid mood label'),
  body('emotion').optional().isIn(EMOTIONS).withMessage('Invalid emotion'),
  body('note').optional().isString().isLength({ max: 500 }).trim(),
  body('tags').optional().isArray(),
  body('timeOfDay').optional().isIn(TIME_OF_DAY)
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }

    const { score, label, emotion, note, tags, timeOfDay } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const entry = new MoodEntry({
      userId: req.userId,
      score,
      label,
      emotion: emotion || 'neutral',
      note: note || '',
      tags: tags || [],
      timeOfDay: timeOfDay || getTimeOfDay(),
      date: today
    });

    await entry.save();

    logger.info(`Mood entry logged for user ${req.userId}: score=${score}`);

    res.status(201).json({
      message: 'Mood logged successfully',
      entry
    });

  } catch (error) {
    logger.error('Mood logging error:', error);
    res.status(500).json({ error: 'Failed to log mood' });
  }
});

// Get mood history
router.get('/history', protect, [
  query('days').optional().isInt({ min: 1, max: 365 }).withMessage('Days must be between 1 and 365')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Validation failed', details: errors.array() });
    }

    const days = parseInt(req.query.days) || 30;
    const history = await MoodEntry.getMoodHistory(req.userId, days);

    const stats = calculateMoodStats(history);

    res.json({
      history,
      stats,
      period: `${days} days`
    });

  } catch (error) {
    logger.error('Mood history error:', error);
    res.status(500).json({ error: 'Failed to retrieve mood history' });
  }
});

// Get today's mood
router.get('/today', protect, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const entry = await MoodEntry.findOne({
      userId: req.userId,
      date: { $gte: today, $lt: tomorrow }
    }).sort({ createdAt: -1 });

    res.json({ entry: entry || null, hasCheckedIn: !!entry });

  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve today\'s mood' });
  }
});

// Get mood stats
router.get('/stats', protect, async (req, res) => {
  try {
    const [week, month] = await Promise.all([
      MoodEntry.getAverageMood(req.userId, 7),
      MoodEntry.getAverageMood(req.userId, 30)
    ]);

    const history30 = await MoodEntry.getMoodHistory(req.userId, 30);
    const stats = calculateMoodStats(history30);

    res.json({
      weekAverage: week.avgScore ? Math.round(week.avgScore * 10) / 10 : null,
      monthAverage: month.avgScore ? Math.round(month.avgScore * 10) / 10 : null,
      weekCount: week.count,
      monthCount: month.count,
      ...stats
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve mood stats' });
  }
});

// Delete mood entry
router.delete('/:id', protect, async (req, res) => {
  try {
    const entry = await MoodEntry.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId
    });

    if (!entry) {
      return res.status(404).json({ error: 'Mood entry not found' });
    }

    res.json({ message: 'Mood entry deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete mood entry' });
  }
});

// Helper: get time of day
function getTimeOfDay() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

// Helper: calculate mood stats
function calculateMoodStats(history) {
  if (!history || history.length === 0) {
    return { trend: 'insufficient_data', averageScore: null, bestDay: null, worstDay: null };
  }

  const scores = history.map(e => e.score);
  const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;

  let trend = 'stable';
  if (history.length >= 6) {
    const mid = Math.floor(history.length / 2);
    const firstHalfAvg = scores.slice(0, mid).reduce((a, b) => a + b, 0) / mid;
    const secondHalfAvg = scores.slice(mid).reduce((a, b) => a + b, 0) / (history.length - mid);
    if (secondHalfAvg > firstHalfAvg + 0.5) trend = 'improving';
    else if (secondHalfAvg < firstHalfAvg - 0.5) trend = 'declining';
  }

  const bestEntry = history.reduce((best, e) => e.score > best.score ? e : best, history[0]);
  const worstEntry = history.reduce((worst, e) => e.score < worst.score ? e : worst, history[0]);

  const emotionCounts = {};
  history.forEach(e => {
    if (e.emotion) emotionCounts[e.emotion] = (emotionCounts[e.emotion] || 0) + 1;
  });
  const dominantEmotion = Object.keys(emotionCounts).sort((a, b) => emotionCounts[b] - emotionCounts[a])[0];

  return {
    trend,
    averageScore: Math.round(averageScore * 10) / 10,
    bestDay: { date: bestEntry.date, score: bestEntry.score },
    worstDay: { date: worstEntry.date, score: worstEntry.score },
    dominantEmotion,
    totalEntries: history.length
  };
}

module.exports = router;
