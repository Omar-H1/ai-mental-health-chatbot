// Crisis Detection Service - Enhanced with negation handling and context awareness
const { crisisResources } = require('../utils/promptTemplates');
const config = require('../config/ai.config');
const CrisisEvent = require('../models/CrisisEvent');
const crypto = require('crypto');
const logger = require('../utils/logger');

class CrisisDetection {
  constructor() {
    this.keywords = config.crisis.keywords;

    // Negation words that flip the meaning
    this.negationWords = [
      "don't", "dont", "do not", "doesn't", "doesnt", "does not",
      "didn't", "didnt", "did not", "won't", "wont", "will not",
      "wouldn't", "wouldnt", "would not", "can't", "cant", "cannot",
      "couldn't", "couldnt", "could not", "shouldn't", "shouldnt",
      "should not", "never", "no", "not", "neither", "nor",
      "no longer", "not anymore", "stopped", "used to"
    ];

    // Context words that indicate talking ABOUT someone else, not self
    this.thirdPersonIndicators = [
      "my friend", "my sister", "my brother", "my mom", "my dad",
      "my mother", "my father", "my partner", "my husband", "my wife",
      "my colleague", "my coworker", "someone i know", "someone else",
      "a person", "they said", "he said", "she said", "he wants",
      "she wants", "they want", "he is", "she is", "they are",
      "he was", "she was", "they were", "for a movie", "in a book",
      "in a film", "character", "fictional", "hypothetically",
      "what if someone", "asking for a friend"
    ];

    // Past tense indicators (historical, not current)
    this.pastTenseIndicators = [
      "used to", "in the past", "years ago", "when i was younger",
      "back then", "previously", "before i got help", "i overcame",
      "i survived", "i got through"
    ];
  }

  /**
   * Analyze message for crisis indicators with negation and context awareness
   */
  analyze(message) {
    const lowerMessage = message.toLowerCase();
    const detectedKeywords = [];
    let level = 'none';
    let isCrisis = false;

    // Check for third-person context (talking about someone else)
    const isThirdPerson = this.thirdPersonIndicators.some(indicator =>
      lowerMessage.includes(indicator)
    );

    // Check for past tense context
    const isPastTense = this.pastTenseIndicators.some(indicator =>
      lowerMessage.includes(indicator)
    );

    // Check high-priority crisis keywords
    for (const keyword of this.keywords.high) {
      if (lowerMessage.includes(keyword.toLowerCase())) {
        // Check for negation near the keyword
        if (!this.isNegated(lowerMessage, keyword.toLowerCase()) && !isThirdPerson && !isPastTense) {
          detectedKeywords.push(keyword);
          level = 'high';
          isCrisis = true;
        }
      }
    }

    // Check medium-priority keywords if no high-priority found
    if (level === 'none') {
      for (const keyword of this.keywords.medium) {
        if (lowerMessage.includes(keyword.toLowerCase())) {
          if (!this.isNegated(lowerMessage, keyword.toLowerCase()) && !isThirdPerson && !isPastTense) {
            detectedKeywords.push(keyword);
            level = 'medium';
            isCrisis = true;
          }
        }
      }
    }

    // Check low-priority keywords
    if (level === 'none') {
      for (const keyword of this.keywords.low) {
        if (lowerMessage.includes(keyword.toLowerCase())) {
          if (!this.isNegated(lowerMessage, keyword.toLowerCase())) {
            detectedKeywords.push(keyword);
            level = 'low';
          }
        }
      }
    }

    return {
      isCrisis,
      level,
      keywords: detectedKeywords,
      negationDetected: detectedKeywords.length === 0 && this.hasAnyKeyword(lowerMessage),
      isThirdPerson,
      isPastTense
    };
  }

  /**
   * Check if a keyword is negated in the message
   * Looks for negation words within a window of 5 words before the keyword
   */
  isNegated(message, keyword) {
    const keywordIndex = message.indexOf(keyword);
    if (keywordIndex === -1) return false;

    // Get the text before the keyword (up to 60 characters / ~10 words)
    const textBefore = message.substring(Math.max(0, keywordIndex - 60), keywordIndex);

    // Check if any negation word appears in the window before the keyword
    for (const negation of this.negationWords) {
      if (textBefore.includes(negation)) {
        return true;
      }
    }

    // Also check for "I'm not" patterns right before
    const immediateContext = message.substring(Math.max(0, keywordIndex - 20), keywordIndex + keyword.length + 20);
    if (/\b(not|no|never|don't|dont|won't|wont)\b/.test(immediateContext)) {
      return true;
    }

    return false;
  }

  /**
   * Check if message contains any crisis keyword at all (before negation check)
   */
  hasAnyKeyword(message) {
    const allKeywords = [
      ...this.keywords.high,
      ...this.keywords.medium,
      ...this.keywords.low
    ];
    return allKeywords.some(kw => message.includes(kw.toLowerCase()));
  }

  /**
   * Get appropriate crisis response based on severity
   */
  getCrisisResponse(level) {
    switch (level) {
      case 'high':
        return {
          message: `I'm very concerned about what you've shared. Your safety is the top priority right now. Please reach out to a crisis professional immediately — they are trained to help and available 24/7.\n\n${crisisResources.emergency}`,
          urgent: true,
          showEmergencyContacts: true
        };

      case 'medium':
        return {
          message: `I hear that you're going through a really difficult time. What you're experiencing sounds serious, and I want to make sure you get the support you need. Please consider reaching out to a crisis counselor who can provide immediate help.\n\n${crisisResources.emergency}`,
          urgent: true,
          showEmergencyContacts: true
        };

      case 'low':
        return {
          message: `It sounds like you're struggling right now, and I want you to know that's okay. These feelings can be overwhelming, but you don't have to face them alone. Would you like to talk about what's going on? I'm also here to help you connect with professional support if you'd like.`,
          urgent: false,
          showEmergencyContacts: false
        };

      default:
        return null;
    }
  }

  /**
   * Log crisis event to database (audit trail)
   */
  async logCrisisEvent(userId, sessionId, analysis, responseType, ipAddress) {
    try {
      // Hash the message for privacy (we don't store raw content)
      const messageHash = analysis.keywords.length > 0
        ? crypto.createHash('sha256').update(analysis.keywords.join(',')).digest('hex')
        : null;

      // Hash IP for privacy
      const ipHash = ipAddress
        ? crypto.createHash('sha256').update(ipAddress).digest('hex')
        : null;

      const crisisEvent = new CrisisEvent({
        userId: userId || null,
        sessionId,
        level: analysis.level,
        triggeredKeywords: analysis.keywords,
        negationDetected: analysis.negationDetected || false,
        messageHash,
        responseType,
        ipHash
      });

      await crisisEvent.save();
      logger.warn(`Crisis event logged: level=${analysis.level}, userId=${userId || 'anonymous'}`);
    } catch (error) {
      logger.error('Failed to log crisis event:', error);
      // Don't throw - crisis logging failure shouldn't block the response
    }
  }

  /**
   * Get emergency resources
   */
  getEmergencyResources() {
    return crisisResources.emergency;
  }

  /**
   * Get professional help resources
   */
  getProfessionalResources() {
    return crisisResources.professional;
  }

  /**
   * Check if message contains help-seeking language
   */
  isSeekingHelp(message) {
    const helpKeywords = [
      'help me', 'need help', 'get help', 'find help',
      'therapist', 'counselor', 'professional', 'doctor', 'psychiatrist',
      'therapy', 'mental health professional', 'see someone'
    ];
    const lowerMessage = message.toLowerCase();
    return helpKeywords.some(keyword => lowerMessage.includes(keyword));
  }

  /**
   * Analyze conversation history for escalating concerns
   */
  analyzeHistory(conversationHistory) {
    if (!conversationHistory || conversationHistory.length < 3) {
      return { escalating: false, concernLevel: 'low' };
    }

    let concernScore = 0;
    const recentMessages = conversationHistory.slice(-5);

    for (const msg of recentMessages) {
      if (msg.role === 'user') {
        const analysis = this.analyze(msg.content);
        if (analysis.level === 'high') concernScore += 3;
        else if (analysis.level === 'medium') concernScore += 2;
        else if (analysis.level === 'low') concernScore += 1;
      }
    }

    return {
      escalating: concernScore >= 4,
      concernLevel: concernScore >= 6 ? 'high' : concernScore >= 3 ? 'medium' : 'low',
      score: concernScore
    };
  }
}

module.exports = new CrisisDetection();
