const mongoose = require('mongoose');

// PHQ-9 and GAD-7 assessment model
const assessmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['PHQ-9', 'GAD-7'],
    required: true
  },
  // Array of { question, answer (0-3) }
  responses: [{
    questionIndex: { type: Number, required: true },
    question: { type: String, required: true },
    answer: { type: Number, min: 0, max: 3, required: true },
    // 0 = Not at all, 1 = Several days, 2 = More than half the days, 3 = Nearly every day
    answerLabel: { type: String }
  }],
  // Total score
  totalScore: {
    type: Number,
    required: true,
    min: 0,
    max: 27 // PHQ-9 max is 27, GAD-7 max is 21
  },
  // Severity level based on score
  severity: {
    type: String,
    enum: ['minimal', 'mild', 'moderate', 'moderately_severe', 'severe'],
    required: true
  },
  // Clinical interpretation
  interpretation: {
    type: String
  },
  // Recommendation
  recommendation: {
    type: String
  },
  // Whether professional help was suggested
  professionalHelpSuggested: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

assessmentSchema.index({ userId: 1, completedAt: -1 });
assessmentSchema.index({ userId: 1, type: 1, completedAt: -1 });

// Static: Calculate PHQ-9 severity
assessmentSchema.statics.calculatePHQ9Severity = function(score) {
  if (score <= 4) return { severity: 'minimal', interpretation: 'Minimal depression', recommendation: 'Continue monitoring your mood. Practice self-care and healthy habits.' };
  if (score <= 9) return { severity: 'mild', interpretation: 'Mild depression', recommendation: 'Consider speaking with a counselor or therapist. Self-help strategies may be beneficial.' };
  if (score <= 14) return { severity: 'moderate', interpretation: 'Moderate depression', recommendation: 'We strongly recommend speaking with a mental health professional. Treatment is very effective.' };
  if (score <= 19) return { severity: 'moderately_severe', interpretation: 'Moderately severe depression', recommendation: 'Please reach out to a mental health professional or your doctor as soon as possible.' };
  return { severity: 'severe', interpretation: 'Severe depression', recommendation: 'Please seek immediate professional help. Contact your doctor or a mental health crisis line today.' };
};

// Static: Calculate GAD-7 severity
assessmentSchema.statics.calculateGAD7Severity = function(score) {
  if (score <= 4) return { severity: 'minimal', interpretation: 'Minimal anxiety', recommendation: 'Your anxiety levels appear manageable. Continue practicing stress-reduction techniques.' };
  if (score <= 9) return { severity: 'mild', interpretation: 'Mild anxiety', recommendation: 'Consider relaxation techniques, mindfulness, and speaking with a counselor if symptoms persist.' };
  if (score <= 14) return { severity: 'moderate', interpretation: 'Moderate anxiety', recommendation: 'We recommend speaking with a mental health professional. Effective treatments are available.' };
  return { severity: 'severe', interpretation: 'Severe anxiety', recommendation: 'Please seek professional help promptly. Anxiety at this level significantly impacts daily life and is very treatable.' };
};

// Static: Get assessment history
assessmentSchema.statics.getHistory = async function(userId, type = null, limit = 10) {
  const query = { userId };
  if (type) query.type = type;
  return this.find(query).sort({ completedAt: -1 }).limit(limit).lean();
};

module.exports = mongoose.model('Assessment', assessmentSchema);
