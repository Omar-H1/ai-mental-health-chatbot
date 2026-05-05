const mongoose = require('mongoose');

// Audit log for crisis events - append-only, never deleted
const crisisEventSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false, // Allow anonymous crisis events
    index: true
  },
  sessionId: {
    type: String,
    required: false
  },
  // Crisis level detected
  level: {
    type: String,
    enum: ['low', 'medium', 'high'],
    required: true
  },
  // Keywords that triggered detection
  triggeredKeywords: [String],
  // Whether negation was detected (false positive prevention)
  negationDetected: {
    type: Boolean,
    default: false
  },
  // The message that triggered the crisis (hashed for privacy)
  messageHash: {
    type: String // SHA-256 hash of message, not the message itself
  },
  // Response type given
  responseType: {
    type: String,
    enum: ['emergency_resources', 'professional_help', 'supportive_monitoring'],
    required: true
  },
  // Whether user acknowledged the crisis resources
  resourcesAcknowledged: {
    type: Boolean,
    default: false
  },
  // IP address (hashed for privacy)
  ipHash: String,
  // Timestamp
  detectedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true,
  // Prevent deletion of crisis events
  strict: true
});

// Index for reporting
crisisEventSchema.index({ level: 1, detectedAt: -1 });
crisisEventSchema.index({ userId: 1, detectedAt: -1 });

// Static: Get crisis event count for user in last N days
crisisEventSchema.statics.getRecentCount = async function(userId, days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  return this.countDocuments({
    userId,
    detectedAt: { $gte: startDate }
  });
};

// Static: Get crisis trend for user
crisisEventSchema.statics.getCrisisTrend = async function(userId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  return this.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        detectedAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$detectedAt' } },
          level: '$level'
        },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.date': 1 } }
  ]);
};

module.exports = mongoose.model('CrisisEvent', crisisEventSchema);
