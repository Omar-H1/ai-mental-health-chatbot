const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    select: false
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  dateOfBirth: Date,
  age: Number,
  onboardingCompleted: { type: Boolean, default: false },
  onboardingData: Object,
  consentGiven: { type: Boolean, default: false },
  consentDate: Date,
  termsAccepted: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  isMinor: { type: Boolean, default: false },
  preferences: Object,
  refreshTokens: [String],
  lastLogin: Date
}, { timestamps: true });

userSchema.pre('save', async function() {
  try {
    if (!this.isModified('password')) return;
    
    const salt = await bcrypt.genSalt(12);
    const hash = await bcrypt.hash(this.password, salt);
    this.password = hash;
    
    if (this.dateOfBirth) {
      const today = new Date();
      const dob = new Date(this.dateOfBirth);
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
      this.age = age;
      this.isMinor = age < 18;
    }
  } catch (err) {
    throw err;
  }
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return new Promise((resolve, reject) => {
    bcrypt.compare(candidatePassword, this.password, (err, isMatch) => {
      if (err) reject(err);
      else resolve(isMatch);
    });
  });
};

userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshTokens;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
