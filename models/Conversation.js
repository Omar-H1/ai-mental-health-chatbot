const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant', 'system'],
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 5000
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  // Metadata for assistant messages
  metadata: {
    crisis: Boolean,
    crisisLevel: String,
    emotionalState: String,
    intent: String,
    distressLevel: String,
    copingStrategies: [String],
    feedback: {
      rating: { type: String, enum: ['positive', 'negative', null], default: null },
      reason: String,
      timestamp: Date
    }
  }
});

const conversationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  sessionId: {
    type: String,
    required: true
  },
  messages: [messageSchema],
  // Session metadata
  startedAt: {
    type: Date,
    default: Date.now
  },
  endedAt: Date,
  isActive: {
    type: Boolean,
    default: true
  },
  // Session summary (generated at end of session)
  summary: {
    topics: [String],
    emotionalJourney: String,
    copingStrategiesUsed: [String],
    keyInsights: [String],
    generatedAt: Date
  },
  // Aggregate stats for this session
  stats: {
    messageCount: { type: Number, default: 0 },
    crisisEventsCount: { type: Number, default: 0 },
    dominantEmotion: String,
    averageDistressLevel: String
  }
}, {
  timestamps: true
});

// Index for efficient queries
conversationSchema.index({ userId: 1, startedAt: -1 });
conversationSchema.index({ sessionId: 1 });

// Auto-expire inactive sessions after 24 hours
conversationSchema.index({ endedAt: 1 }, { expireAfterSeconds: 86400, sparse: true });

module.exports = mongoose.model('Conversation', conversationSchema);
