const mongoose = require('mongoose');

const moodEntrySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  // Mood score 1-10
  score: {
    type: Number,
    required: true,
    min: 1,
    max: 10
  },
  // Emoji label
  label: {
    type: String,
    enum: ['terrible', 'very_bad', 'bad', 'poor', 'okay', 'fine', 'good', 'great', 'excellent', 'amazing'],
    required: true
  },
  // Primary emotion
  emotion: {
    type: String,
    enum: ['anxious', 'depressed', 'stressed', 'angry', 'neutral', 'calm', 'happy', 'hopeful', 'grateful', 'other'],
    default: 'neutral'
  },
  // Optional note
  note: {
    type: String,
    maxlength: 500,
    default: ''
  },
  // Context tags
  tags: [{
    type: String,
    enum: ['work', 'relationships', 'health', 'sleep', 'exercise', 'social', 'family', 'finances', 'other']
  }],
  // Time of day
  timeOfDay: {
    type: String,
    enum: ['morning', 'afternoon', 'evening', 'night'],
    default: 'morning'
  },
  // Date (date only, no time - for daily tracking)
  date: {
    type: Date,
    required: true,
    default: () => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d;
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// One entry per user per day (allow multiple if needed)
moodEntrySchema.index({ userId: 1, date: -1 });

// Static method to get mood history for chart
moodEntrySchema.statics.getMoodHistory = async function(userId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  return this.find({
    userId,
    date: { $gte: startDate }
  })
  .sort({ date: 1 })
  .select('score label emotion date note tags')
  .lean();
};

// Static method to get average mood for period
moodEntrySchema.statics.getAverageMood = async function(userId, days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const result = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId), date: { $gte: startDate } } },
    { $group: { _id: null, avgScore: { $avg: '$score' }, count: { $sum: 1 } } }
  ]);

  return result[0] || { avgScore: null, count: 0 };
};

module.exports = mongoose.model('MoodEntry', moodEntrySchema);
