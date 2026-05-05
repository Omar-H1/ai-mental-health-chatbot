const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = rateLimit;
const { body, validationResult } = require('express-validator');

const connectDB = require('./database/connection');
const logger = require('./utils/logger');
const chatService = require('./services/chatService');
const conversationManager = require('./utils/conversationManager');
const crisisDetection = require('./services/crisisDetection');

// Routes
const authRoutes = require('./routes/auth');
const moodRoutes = require('./routes/mood');
const assessmentRoutes = require('./routes/assessment');
const gdprRoutes = require('./routes/gdpr');

// Auth middleware
const { protect, optionalAuth } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3001;

// Connect to MongoDB
connectDB();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://api.groq.com', 'https://api.together.xyz', 'https://api-inference.huggingface.co']
    }
  },
  crossOriginEmbedderPolicy: false
}));

// CORS
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`CORS policy: Origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Rate limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

// Auth rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

// Chat rate limiting
const chatLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 20,
  message: { error: 'You are sending messages too quickly. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.userId || ipKeyGenerator(req)
});

app.use('/api', generalLimiter);
app.use('/auth', authLimiter);

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} - IP: ${req.ip}`);
  next();
});

// API routes
app.use('/auth', authRoutes);
app.use('/api/mood', moodRoutes);
app.use('/api/assessment', assessmentRoutes);
app.use('/api/gdpr', gdprRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Mental Health Chatbot API',
    version: '3.0.0',
    database: require('mongoose').connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Chat endpoint
app.post('/chat', optionalAuth, chatLimiter, [
  body('message')
    .trim()
    .notEmpty().withMessage('Message is required')
    .isLength({ max: 2000 }).withMessage('Message too long (max 2000 characters)')
    .escape(),
  body('userId').optional().isString().trim(),
  body('sessionId').optional().isString().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: errors.array()[0].msg,
        response: "Please share what's on your mind. I'm here to listen."
      });
    }

    const userId = req.userId || req.body.userId || `anon-${req.ip}`;
    const sessionId = req.body.sessionId || `session-${Date.now()}`;
    const message = req.body.message;

    const conversationHistory = conversationManager.getHistory(userId);

    const result = await chatService.processMessage(message, conversationHistory, userId);

    conversationManager.addMessage(userId, 'user', message);
    conversationManager.addMessage(userId, 'assistant', result.response);

    if (result.crisis && result.crisisLevel) {
      const crisisAnalysis = {
        level: result.crisisLevel,
        keywords: result.triggeredKeywords || [],
        negationDetected: false
      };
      await crisisDetection.logCrisisEvent(
        req.userId || null,
        sessionId,
        crisisAnalysis,
        result.crisisLevel === 'high' ? 'emergency_resources' : 'professional_help',
        req.ip
      );
    }

    res.json(result);

  } catch (error) {
    logger.error('Error processing chat message:', error);
    res.status(500).json({
      error: 'Internal server error',
      response: "I apologize, but I'm having trouble processing your message right now. Please try again in a moment. If you're in crisis, please contact emergency services immediately.",
      crisis: false
    });
  }
});

// Message feedback endpoint
app.post('/chat/feedback', optionalAuth, [
  body('messageId').notEmpty().withMessage('Message ID required'),
  body('rating').isIn(['positive', 'negative']).withMessage('Rating must be positive or negative'),
  body('reason').optional().isString().isLength({ max: 200 }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { messageId, rating, reason } = req.body;
    logger.info(`Message feedback: messageId=${messageId}, rating=${rating}, reason=${reason || 'none'}`);

    res.json({ message: 'Feedback received. Thank you for helping us improve.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save feedback' });
  }
});

// Reflection endpoint
app.get('/reflection/:userId', optionalAuth, (req, res) => {
  try {
    const userId = req.userId || req.params.userId;
    const reflection = chatService.getUserReflection(userId);
    res.json(reflection);
  } catch (error) {
    logger.error('Error getting reflection:', error);
    res.status(500).json({ error: 'Failed to generate reflection' });
  }
});

// Summary endpoint
app.get('/summary/:userId/:period?', optionalAuth, (req, res) => {
  try {
    const userId = req.userId || req.params.userId;
    const period = req.params.period || 'medium';
    const summary = chatService.getPeriodicSummary(userId, period);
    res.json(summary);
  } catch (error) {
    logger.error('Error getting summary:', error);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
});

// Clear history endpoint
app.post('/clear-history', optionalAuth, async (req, res) => {
  try {
    const userId = req.userId || req.body.userId || 'default-user';
    conversationManager.clearHistory(userId);
    res.json({ success: true, message: 'Conversation history cleared' });
  } catch (error) {
    logger.error('Error clearing history:', error);
    res.status(500).json({ error: 'Failed to clear history' });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);

  if (err.message && err.message.includes('CORS')) {
    return res.status(403).json({ error: 'CORS policy violation' });
  }

  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`🚀 Mental Health Chatbot API running on port ${PORT}`);
  logger.info(`📊 Health check: http://localhost:${PORT}/health`);
  logger.info(`💬 Chat endpoint: http://localhost:${PORT}/chat`);
  logger.info(`🔐 Auth endpoints: http://localhost:${PORT}/auth`);
  logger.info(`📈 Mood tracking: http://localhost:${PORT}/api/mood`);
  logger.info(`📋 Assessments: http://localhost:${PORT}/api/assessment`);
});

module.exports = app;
