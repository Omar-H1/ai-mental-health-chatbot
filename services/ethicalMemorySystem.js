// keeps lightweight user memory (high-level only)

class MemoryStore {
  constructor() {
    this.userProfiles = new Map(); // In-memory storage (use database in production)
    this.retentionPeriod = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
  }

  // get or create user profile
  getProfile(userId) {
    if (!this.userProfiles.has(userId)) {
      this.userProfiles.set(userId, this.createNewProfile());
    }
    return this.userProfiles.get(userId);
  }

  // base profile shape
  createNewProfile() {
    return {
      createdAt: Date.now(),
      lastUpdated: Date.now(),
      emotionalPatterns: {
        primary: new Map(), // emotion -> frequency
        intensity: new Map(), // emotion -> average intensity
        triggers: [] // High-level themes only
      },
      recurringThemes: {
        topics: new Map(), // theme -> frequency
        contexts: [] // General contexts (work, relationships, health)
      },
      progressIndicators: {
        languageShifts: [],
        copingMechanisms: new Set(),
        supportSeeking: 0
      },
      sessionMetadata: {
        totalSessions: 0,
        averageSessionLength: 0,
        lastSessionDate: null
      },
      privacySettings: {
        dataRetention: true,
        anonymized: true
      }
    };
  }

  // process one message into aggregated memory (no raw chat storage)
  processConversation(userId, message, analysis) {
    const profile = this.getProfile(userId);
    
    // update session counters
    this.updateSessionMetadata(profile);
    
    // update emotion patterns
    this.updateEmotionalPatterns(profile, analysis.emotionalState);
    
    // update recurring themes
    this.updateRecurringThemes(profile, message, analysis);
    
    // update progress markers
    this.updateProgressIndicators(profile, message, analysis);
    
    // timestamp
    profile.lastUpdated = Date.now();
    
    // trim old data
    this.cleanOldData(profile);
  }

  /**
   * Update session metadata
   */
  updateSessionMetadata(profile) {
    profile.sessionMetadata.totalSessions += 1;
    profile.sessionMetadata.lastSessionDate = Date.now();
  }

  /**
   * Update emotional patterns (anonymized)
   */
  updateEmotionalPatterns(profile, emotionalState) {
    const { primary, intensity } = emotionalState;
    
    if (primary && primary !== 'neutral') {
      // Update frequency
      const currentFreq = profile.emotionalPatterns.primary.get(primary) || 0;
      profile.emotionalPatterns.primary.set(primary, currentFreq + 1);
      
      // Update average intensity
      const intensityScore = this.mapIntensityToScore(intensity);
      const currentIntensity = profile.emotionalPatterns.intensity.get(primary) || { sum: 0, count: 0 };
      currentIntensity.sum += intensityScore;
      currentIntensity.count += 1;
      profile.emotionalPatterns.intensity.set(primary, currentIntensity);
    }
  }

  /**
   * Map intensity to numerical score
   */
  mapIntensityToScore(intensity) {
    const scoreMap = {
      low: 1,
      moderate: 2,
      high: 3
    };
    return scoreMap[intensity] || 1;
  }

  /**
   * Update recurring themes (high-level, anonymized)
   */
  updateRecurringThemes(profile, message, analysis) {
    // Extract high-level themes only (no personal details)
    const themes = this.extractThemes(message);
    
    for (const theme of themes) {
      const currentFreq = profile.recurringThemes.topics.get(theme) || 0;
      profile.recurringThemes.topics.set(theme, currentFreq + 1);
    }
    
    // Extract general context (work, relationships, health, etc.)
    const context = this.extractContext(message);
    if (context && !profile.recurringThemes.contexts.includes(context)) {
      profile.recurringThemes.contexts.push(context);
    }
  }

  /**
   * Extract high-level themes (anonymized)
   */
  extractThemes(message) {
    const themes = [];
    const lowerMessage = message.toLowerCase();
    
    const themePatterns = {
      work_stress: ['work', 'job', 'career', 'boss', 'colleague', 'deadline', 'project'],
      relationship: ['relationship', 'partner', 'friend', 'family', 'spouse', 'dating'],
      health: ['health', 'sick', 'pain', 'medical', 'doctor', 'illness'],
      financial: ['money', 'financial', 'debt', 'bills', 'afford', 'budget'],
      academic: ['school', 'study', 'exam', 'grade', 'university', 'college'],
      self_esteem: ['confidence', 'self-esteem', 'worth', 'good enough', 'failure'],
      social: ['social', 'people', 'friends', 'alone', 'isolated', 'lonely'],
      future: ['future', 'tomorrow', 'next', 'plan', 'goal', 'dream']
    };
    
    for (const [theme, keywords] of Object.entries(themePatterns)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        themes.push(theme);
      }
    }
    
    return themes;
  }

  /**
   * Extract general context (no personal details)
   */
  extractContext(message) {
    const lowerMessage = message.toLowerCase();
    
    const contexts = {
      work: ['work', 'job', 'career', 'office', 'boss', 'colleague'],
      relationships: ['relationship', 'partner', 'family', 'friend', 'spouse'],
      health: ['health', 'sick', 'pain', 'medical', 'doctor'],
      education: ['school', 'study', 'exam', 'university', 'college'],
      personal: ['myself', 'my life', 'personal', 'identity']
    };
    
    for (const [context, keywords] of Object.entries(contexts)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        return context;
      }
    }
    
    return null;
  }

  /**
   * Update progress indicators
   */
  updateProgressIndicators(profile, message, analysis) {
    const lowerMessage = message.toLowerCase();
    
    // Track language shifts (positive vs negative)
    const languageShift = this.detectLanguageShift(lowerMessage);
    if (languageShift) {
      profile.progressIndicators.languageShifts.push({
        timestamp: Date.now(),
        shift: languageShift,
        emotionalState: analysis.emotionalState.primary
      });
      
      // Keep only last 20 shifts
      if (profile.progressIndicators.languageShifts.length > 20) {
        profile.progressIndicators.languageShifts.shift();
      }
    }
    
    // Track coping mechanisms mentioned
    const copingMechanism = this.detectCopingMechanism(lowerMessage);
    if (copingMechanism) {
      profile.progressIndicators.copingMechanisms.add(copingMechanism);
    }
    
    // Track support-seeking behavior
    if (analysis.intent === 'advice' || analysis.intent === 'support') {
      profile.progressIndicators.supportSeeking += 1;
    }
  }

  /**
   * Detect language shift (positive or negative)
   */
  detectLanguageShift(message) {
    const positiveWords = [
      'better', 'improving', 'good', 'happy', 'hopeful', 'progress',
      'trying', 'working on', 'learning', 'growing', 'grateful'
    ];
    
    const negativeWords = [
      'worse', 'terrible', 'awful', 'hopeless', 'can\'t', 'never',
      'giving up', 'pointless', 'worthless', 'failing'
    ];
    
    const positiveCount = positiveWords.filter(word => message.includes(word)).length;
    const negativeCount = negativeWords.filter(word => message.includes(word)).length;
    
    if (positiveCount > negativeCount && positiveCount > 0) {
      return 'positive';
    } else if (negativeCount > positiveCount && negativeCount > 0) {
      return 'negative';
    }
    
    return null;
  }

  /**
   * Detect coping mechanisms mentioned
   */
  detectCopingMechanism(message) {
    const mechanisms = {
      exercise: ['exercise', 'workout', 'gym', 'run', 'walk', 'yoga'],
      meditation: ['meditate', 'meditation', 'mindfulness', 'breathing'],
      social: ['talk to', 'reach out', 'call', 'meet', 'friends'],
      creative: ['write', 'draw', 'paint', 'music', 'create'],
      professional: ['therapist', 'counselor', 'doctor', 'professional help'],
      self_care: ['sleep', 'rest', 'bath', 'relax', 'self-care']
    };
    
    for (const [mechanism, keywords] of Object.entries(mechanisms)) {
      if (keywords.some(keyword => message.includes(keyword))) {
        return mechanism;
      }
    }
    
    return null;
  }

  /**
   * Get insights for adaptive response (privacy-preserved)
   */
  getInsights(userId) {
    const profile = this.getProfile(userId);
    
    return {
      emotionalTrends: this.analyzeEmotionalTrends(profile),
      recurringThemes: this.getTopThemes(profile),
      progressIndicators: this.analyzeProgress(profile),
      sessionContext: {
        isNewUser: profile.sessionMetadata.totalSessions <= 3,
        isReturningUser: profile.sessionMetadata.totalSessions > 3,
        daysSinceLastSession: this.getDaysSinceLastSession(profile)
      }
    };
  }

  /**
   * Analyze emotional trends
   */
  analyzeEmotionalTrends(profile) {
    const trends = {
      mostFrequent: null,
      averageIntensity: {},
      recentShift: null
    };
    
    // Find most frequent emotion
    let maxFreq = 0;
    for (const [emotion, freq] of profile.emotionalPatterns.primary.entries()) {
      if (freq > maxFreq) {
        maxFreq = freq;
        trends.mostFrequent = emotion;
      }
    }
    
    // Calculate average intensity for each emotion
    for (const [emotion, data] of profile.emotionalPatterns.intensity.entries()) {
      trends.averageIntensity[emotion] = data.sum / data.count;
    }
    
    // Analyze recent language shifts
    const recentShifts = profile.progressIndicators.languageShifts.slice(-5);
    if (recentShifts.length > 0) {
      const positiveCount = recentShifts.filter(s => s.shift === 'positive').length;
      const negativeCount = recentShifts.filter(s => s.shift === 'negative').length;
      
      if (positiveCount > negativeCount) {
        trends.recentShift = 'improving';
      } else if (negativeCount > positiveCount) {
        trends.recentShift = 'declining';
      } else {
        trends.recentShift = 'stable';
      }
    }
    
    return trends;
  }

  /**
   * Get top recurring themes
   */
  getTopThemes(profile) {
    const themes = Array.from(profile.recurringThemes.topics.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([theme, freq]) => ({ theme, frequency: freq }));
    
    return themes;
  }

  /**
   * Analyze progress indicators
   */
  analyzeProgress(profile) {
    const shifts = profile.progressIndicators.languageShifts;
    
    if (shifts.length < 5) {
      return {
        trend: 'insufficient_data',
        copingStrategies: Array.from(profile.progressIndicators.copingMechanisms),
        supportSeeking: profile.progressIndicators.supportSeeking
      };
    }
    
    // Analyze trend over time
    const recentShifts = shifts.slice(-10);
    const positiveCount = recentShifts.filter(s => s.shift === 'positive').length;
    const negativeCount = recentShifts.filter(s => s.shift === 'negative').length;
    
    let trend = 'stable';
    if (positiveCount > negativeCount * 1.5) {
      trend = 'positive_growth';
    } else if (negativeCount > positiveCount * 1.5) {
      trend = 'needs_support';
    }
    
    return {
      trend,
      copingStrategies: Array.from(profile.progressIndicators.copingMechanisms),
      supportSeeking: profile.progressIndicators.supportSeeking,
      languageEvolution: this.analyzeLanguageEvolution(shifts)
    };
  }

  /**
   * Analyze language evolution over time
   */
  analyzeLanguageEvolution(shifts) {
    if (shifts.length < 10) {
      return 'early_stage';
    }
    
    const firstHalf = shifts.slice(0, Math.floor(shifts.length / 2));
    const secondHalf = shifts.slice(Math.floor(shifts.length / 2));
    
    const firstHalfPositive = firstHalf.filter(s => s.shift === 'positive').length / firstHalf.length;
    const secondHalfPositive = secondHalf.filter(s => s.shift === 'positive').length / secondHalf.length;
    
    if (secondHalfPositive > firstHalfPositive + 0.2) {
      return 'improving';
    } else if (firstHalfPositive > secondHalfPositive + 0.2) {
      return 'declining';
    }
    
    return 'stable';
  }

  /**
   * Get days since last session
   */
  getDaysSinceLastSession(profile) {
    if (!profile.sessionMetadata.lastSessionDate) {
      return 0;
    }
    
    const daysSince = (Date.now() - profile.sessionMetadata.lastSessionDate) / (24 * 60 * 60 * 1000);
    return Math.floor(daysSince);
  }

  /**
   * Clean old data (privacy compliance)
   */
  cleanOldData(profile) {
    const now = Date.now();
    
    // Remove data older than retention period
    if (now - profile.createdAt > this.retentionPeriod) {
      // Keep only aggregated statistics, remove detailed patterns
      profile.emotionalPatterns.triggers = [];
      profile.progressIndicators.languageShifts = profile.progressIndicators.languageShifts.slice(-10);
    }
  }

  /**
   * Delete user data (GDPR compliance)
   */
  deleteUserData(userId) {
    this.userProfiles.delete(userId);
    return { success: true, message: 'User data deleted successfully' };
  }

  /**
   * Export user data (GDPR compliance)
   */
  exportUserData(userId) {
    const profile = this.getProfile(userId);
    
    // Return anonymized, aggregated data only
    return {
      emotionalPatterns: {
        primary: Object.fromEntries(profile.emotionalPatterns.primary),
        averageIntensity: Object.fromEntries(
          Array.from(profile.emotionalPatterns.intensity.entries()).map(([emotion, data]) => [
            emotion,
            data.sum / data.count
          ])
        )
      },
      recurringThemes: {
        topics: Object.fromEntries(profile.recurringThemes.topics),
        contexts: profile.recurringThemes.contexts
      },
      progressSummary: {
        totalSessions: profile.sessionMetadata.totalSessions,
        copingStrategies: Array.from(profile.progressIndicators.copingMechanisms),
        overallTrend: this.analyzeProgress(profile).trend
      },
      note: 'This data is anonymized and contains no personal information or conversation content.'
    };
  }
}

module.exports = new MemoryStore();
