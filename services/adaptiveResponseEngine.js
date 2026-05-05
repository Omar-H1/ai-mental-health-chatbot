// response helper for intent/emotion/distress checks

class ResponseAnalyzer {
  constructor() {
    this.intentPatterns = this.initializeIntentPatterns();
    this.emotionalIndicators = this.initializeEmotionalIndicators();
    this.distressLevels = ['low', 'moderate', 'high', 'critical'];
  }

  // setup intent patterns
  initializeIntentPatterns() {
    return {
      venting: {
        keywords: [
          'just need to talk',
          'need to vent',
          'get this off my chest',
          'so frustrated',
          'can\'t believe',
          'hate when',
          'sick of',
          'tired of',
          'annoyed',
          'irritated'
        ],
        patterns: [
          /just (want|need) to (talk|vent|share)/i,
          /get (this|it) off my chest/i,
          /need someone to listen/i
        ]
      },
      advice: {
        keywords: [
          'what should i do',
          'how can i',
          'what can i',
          'help me',
          'advice',
          'suggest',
          'recommend',
          'tips',
          'strategies',
          'how to',
          'ways to'
        ],
        patterns: [
          /what (should|can|could) i do/i,
          /how (can|do|should) i/i,
          /any (advice|suggestions|tips)/i,
          /help me (with|to|figure)/i
        ]
      },
      reflection: {
        keywords: [
          'thinking about',
          'wondering',
          'trying to understand',
          'make sense of',
          'confused about',
          'not sure why',
          'don\'t know if',
          'is it normal',
          'am i',
          'does this mean'
        ],
        patterns: [
          /trying to (understand|figure out|make sense)/i,
          /wondering (if|why|about)/i,
          /is (it|this) normal/i,
          /does (this|it) mean/i
        ]
      },
      support: {
        keywords: [
          'feeling alone',
          'no one understands',
          'nobody cares',
          'isolated',
          'lonely',
          'by myself',
          'need support',
          'need someone'
        ],
        patterns: [
          /feel(ing)? (alone|lonely|isolated)/i,
          /no one (understands|cares|listens)/i,
          /need (support|someone|help)/i
        ]
      }
    };
  }

  // setup emotion indicators
  initializeEmotionalIndicators() {
    return {
      anxiety: {
        keywords: ['anxious', 'worried', 'nervous', 'panic', 'fear', 'scared', 'overwhelmed'],
        intensity: {
          low: ['a bit worried', 'slightly anxious', 'little nervous'],
          moderate: ['anxious', 'worried', 'nervous', 'stressed'],
          high: ['very anxious', 'extremely worried', 'panic', 'terrified', 'overwhelmed']
        }
      },
      depression: {
        keywords: ['depressed', 'sad', 'hopeless', 'empty', 'numb', 'worthless', 'down'],
        intensity: {
          low: ['a bit sad', 'feeling down', 'little blue'],
          moderate: ['sad', 'depressed', 'down', 'low'],
          high: ['very depressed', 'extremely sad', 'hopeless', 'worthless', 'empty']
        }
      },
      anger: {
        keywords: ['angry', 'mad', 'furious', 'frustrated', 'irritated', 'rage'],
        intensity: {
          low: ['a bit annoyed', 'slightly frustrated'],
          moderate: ['angry', 'frustrated', 'irritated', 'mad'],
          high: ['furious', 'enraged', 'extremely angry']
        }
      },
      stress: {
        keywords: ['stressed', 'pressure', 'overwhelmed', 'burned out', 'exhausted'],
        intensity: {
          low: ['a bit stressed', 'little pressure'],
          moderate: ['stressed', 'under pressure', 'overwhelmed'],
          high: ['extremely stressed', 'burned out', 'can\'t cope']
        }
      }
    };
  }

  // main analyzer
  analyze(message, conversationHistory = []) {
    const lowerMessage = message.toLowerCase();
    
    // detect intent
    const intent = this.detectIntent(lowerMessage);
    
    // detect emotion
    const emotionalState = this.detectEmotionalState(lowerMessage);
    
    // estimate distress
    const distressLevel = this.assessDistressLevel(lowerMessage, emotionalState, conversationHistory);
    
    // choose response strategy
    const responseStrategy = this.determineResponseStrategy(intent, emotionalState, distressLevel);
    
    return {
      intent,
      emotionalState,
      distressLevel,
      responseStrategy,
      metadata: {
        requiresValidation: intent === 'venting' || distressLevel === 'high',
        requiresActionableAdvice: intent === 'advice',
        requiresReflectiveQuestions: intent === 'reflection',
        requiresEmpathy: distressLevel !== 'low',
        urgencyLevel: this.mapDistressToUrgency(distressLevel)
      }
    };
  }

  // detect user intent
  detectIntent(message) {
    const scores = {};
    
    for (const [intentType, config] of Object.entries(this.intentPatterns)) {
      let score = 0;
      
      // keyword hits
      for (const keyword of config.keywords) {
        if (message.includes(keyword)) {
          score += 1;
        }
      }
      
      // regex hits
      for (const pattern of config.patterns) {
        if (pattern.test(message)) {
          score += 2; // regex is stronger signal
        }
      }
      
      scores[intentType] = score;
    }
    
    // pick highest scoring intent
    const maxScore = Math.max(...Object.values(scores));
    if (maxScore === 0) {
      return 'general';
    }
    
    const detectedIntent = Object.keys(scores).find(key => scores[key] === maxScore);
    return detectedIntent || 'general';
  }

  // detect emotion + intensity
  detectEmotionalState(message) {
    const detectedEmotions = [];
    
    for (const [emotion, config] of Object.entries(this.emotionalIndicators)) {
      // see if emotion keywords are present
      const hasEmotion = config.keywords.some(keyword => message.includes(keyword));
      
      if (hasEmotion) {
        // pick intensity
        let intensity = 'moderate';
        
        for (const [level, phrases] of Object.entries(config.intensity)) {
          if (phrases.some(phrase => message.includes(phrase))) {
            intensity = level;
            break;
          }
        }
        
        detectedEmotions.push({
          emotion,
          intensity,
          confidence: this.calculateEmotionConfidence(message, config)
        });
      }
    }
    
    // sort by confidence and return top emotion
    if (detectedEmotions.length === 0) {
      return { primary: 'neutral', intensity: 'low', secondary: [] };
    }
    
    detectedEmotions.sort((a, b) => b.confidence - a.confidence);
    
    return {
      primary: detectedEmotions[0].emotion,
      intensity: detectedEmotions[0].intensity,
      secondary: detectedEmotions.slice(1).map(e => e.emotion)
    };
  }

  // confidence score for emotion
  calculateEmotionConfidence(message, emotionConfig) {
    let confidence = 0;
    
    for (const keyword of emotionConfig.keywords) {
      if (message.includes(keyword)) {
        confidence += 0.3;
      }
    }
    
    // small boost for intensity words
    if (message.includes('very') || message.includes('extremely') || message.includes('really')) {
      confidence += 0.2;
    }
    
    return Math.min(confidence, 1.0);
  }

  // estimate distress from text + recent history
  assessDistressLevel(message, emotionalState, conversationHistory) {
    let distressScore = 0;
    
    // 1) emotional intensity
    if (emotionalState.intensity === 'high') {
      distressScore += 3;
    } else if (emotionalState.intensity === 'moderate') {
      distressScore += 2;
    } else {
      distressScore += 1;
    }
    
    // 2) crisis words
    const crisisKeywords = [
      'can\'t take it',
      'can\'t go on',
      'give up',
      'no point',
      'hopeless',
      'worthless',
      'end it',
      'hurt myself'
    ];
    
    for (const keyword of crisisKeywords) {
      if (message.includes(keyword)) {
        distressScore += 2;
      }
    }
    
    // 3) duration words
    const durationKeywords = ['weeks', 'months', 'years', 'always', 'constantly', 'every day'];
    if (durationKeywords.some(kw => message.includes(kw))) {
      distressScore += 1;
    }
    
    // 4) recent escalation in history
    if (conversationHistory.length > 0) {
      const recentUserMessages = conversationHistory
        .filter(msg => msg.role === 'user')
        .slice(-3);
      
      const escalating = recentUserMessages.every(msg => 
        this.hasNegativeLanguage(msg.content)
      );
      
      if (escalating) {
        distressScore += 1;
      }
    }
    
    // map score -> distress level
    if (distressScore >= 6) return 'critical';
    if (distressScore >= 4) return 'high';
    if (distressScore >= 2) return 'moderate';
    return 'low';
  }

  // quick negative language check
  hasNegativeLanguage(message) {
    const negativeWords = [
      'bad', 'worse', 'terrible', 'awful', 'horrible',
      'can\'t', 'won\'t', 'never', 'no one', 'nothing'
    ];
    
    return negativeWords.some(word => message.toLowerCase().includes(word));
  }

  // decide response strategy
  determineResponseStrategy(intent, emotionalState, distressLevel) {
    const strategy = {
      approach: '',
      tone: '',
      elements: [],
      aiPromptModifier: ''
    };
    
    // choose approach from intent
    switch (intent) {
      case 'venting':
        strategy.approach = 'validating';
        strategy.elements = ['active_listening', 'validation', 'empathy'];
        strategy.aiPromptModifier = 'Focus on validating feelings and providing a safe space to express emotions. Avoid giving advice unless asked.';
        break;
        
      case 'advice':
        strategy.approach = 'solution-focused';
        strategy.elements = ['understanding', 'practical_suggestions', 'coping_strategies'];
        strategy.aiPromptModifier = 'Provide practical, actionable advice and coping strategies. Be specific and helpful.';
        break;
        
      case 'reflection':
        strategy.approach = 'exploratory';
        strategy.elements = ['reflective_questions', 'perspective', 'insight'];
        strategy.aiPromptModifier = 'Ask thoughtful questions to help the user explore their feelings and gain insight. Be curious and non-judgmental.';
        break;
        
      case 'support':
        strategy.approach = 'supportive';
        strategy.elements = ['reassurance', 'connection', 'encouragement'];
        strategy.aiPromptModifier = 'Provide emotional support and reassurance. Help the user feel less alone and more connected.';
        break;
        
      default:
        strategy.approach = 'balanced';
        strategy.elements = ['empathy', 'understanding', 'support'];
        strategy.aiPromptModifier = 'Provide balanced support with empathy and understanding.';
    }
    
    // tone changes with distress
    if (distressLevel === 'critical' || distressLevel === 'high') {
      strategy.tone = 'calm_and_grounding';
      strategy.elements.push('crisis_awareness', 'safety_focus');
    } else if (distressLevel === 'moderate') {
      strategy.tone = 'warm_and_supportive';
    } else {
      strategy.tone = 'friendly_and_encouraging';
    }
    
    // extra tweaks by emotion
    if (emotionalState.primary === 'anxiety') {
      strategy.elements.push('grounding_techniques');
    } else if (emotionalState.primary === 'depression') {
      strategy.elements.push('hope_and_encouragement');
    } else if (emotionalState.primary === 'anger') {
      strategy.elements.push('validation_of_anger', 'healthy_expression');
    }
    
    return strategy;
  }

  // map distress to urgency text
  mapDistressToUrgency(distressLevel) {
    const urgencyMap = {
      low: 'routine',
      moderate: 'elevated',
      high: 'urgent',
      critical: 'immediate'
    };
    
    return urgencyMap[distressLevel] || 'routine';
  }

  // build prompt with analysis context
  generateEnhancedPrompt(basePrompt, analysis) {
    const { intent, emotionalState, distressLevel, responseStrategy } = analysis;
    
    let enhancedPrompt = basePrompt + '\n\n';
    enhancedPrompt += `CURRENT CONTEXT:\n`;
    enhancedPrompt += `- User Intent: ${intent}\n`;
    enhancedPrompt += `- Emotional State: ${emotionalState.primary} (${emotionalState.intensity})\n`;
    enhancedPrompt += `- Distress Level: ${distressLevel}\n`;
    enhancedPrompt += `- Response Approach: ${responseStrategy.approach}\n`;
    enhancedPrompt += `- Tone: ${responseStrategy.tone}\n\n`;
    enhancedPrompt += `RESPONSE STRATEGY:\n`;
    enhancedPrompt += `${responseStrategy.aiPromptModifier}\n\n`;
    enhancedPrompt += `Key Elements to Include: ${responseStrategy.elements.join(', ')}\n`;
    
    return enhancedPrompt;
  }
}

module.exports = new ResponseAnalyzer();
