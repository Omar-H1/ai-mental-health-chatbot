// chat service (main chatbot flow)

const crisisDetection = require('./crisisDetection');
const aiService = require('./aiService');
const adaptiveResponseEngine = require('./adaptiveResponseEngine');
const ethicalMemorySystem = require('./ethicalMemorySystem');
const reflectionTrack = require('./reflectionTrack');
const { 
  responseTemplates, 
  getCopingStrategies, 
  getRandomItem,
  buildContextPrompt 
} = require('../utils/promptTemplates');

class ChatService {
  constructor() {
    this.fallbackResponses = this.initializeFallbackResponses();
  }

  /**
   * Initialize fallback responses for when AI is unavailable
   */
  initializeFallbackResponses() {
    return {
      anxiety: [
        "I hear that you're feeling anxious. Anxiety can be overwhelming, but there are techniques that can help. Would you like me to share some grounding exercises?",
        "Anxiety is a natural response, but it doesn't have to control you. Let's work through this together. Have you tried any breathing exercises?",
        "Thank you for sharing that you're feeling anxious. Your feelings are valid. Sometimes it helps to focus on what we can control right now."
      ],
      depression: [
        "I'm sorry you're going through this difficult time. Depression can make everything feel heavy, but you're not alone. Small steps can make a difference.",
        "What you're experiencing is real and valid. Depression is challenging, but reaching out like this is a sign of strength. How long have you been feeling this way?",
        "I hear you, and I want you to know that these feelings, while painful, can improve with support. Have you considered speaking with a mental health professional?"
      ],
      stress: [
        "Stress can be really overwhelming. It's important to acknowledge what you're going through. What's been the main source of stress for you?",
        "I understand you're feeling stressed. Let's take this one step at a time. What feels most pressing right now?",
        "Stress affects us all differently. Thank you for sharing. Would it help to talk about what's causing the stress?"
      ],
      general: [
        "Thank you for opening up to me. I'm here to listen and support you. Tell me more about what's on your mind.",
        "I appreciate you sharing that with me. Your feelings matter. How can I best support you right now?",
        "I'm here for you. Sometimes just talking about what we're going through can help. What would be most helpful for you right now?"
      ]
    };
  }

  /**
   * Main message processing function
   */
  async processMessage(message, conversationHistory = [], userId = 'default-user') {
    try {
      // 1) quick intent/emotion/distress check
      const adaptiveAnalysis = adaptiveResponseEngine.analyze(message, conversationHistory);
      
      // 2) crisis check
      const crisisAnalysis = crisisDetection.analyze(message);
      
      if (crisisAnalysis.isCrisis) {
        const crisisResponse = crisisDetection.getCrisisResponse(crisisAnalysis.level);
        return {
          response: crisisResponse.message,
          crisis: true,
          crisisLevel: crisisAnalysis.level,
          urgent: crisisResponse.urgent,
          emergencyResources: crisisResponse.showEmergencyContacts ? 
            crisisDetection.getEmergencyResources() : null
        };
      }

      // also check recent history for escalation
      const historyAnalysis = crisisDetection.analyzeHistory(conversationHistory);
      if (historyAnalysis.escalating && historyAnalysis.concernLevel === 'high') {
        return {
          response: `I've noticed that you've been sharing some concerning thoughts. I want to make sure you're getting the support you need. While I'm here to listen, I really encourage you to speak with a mental health professional who can provide more comprehensive help.\n\n${crisisDetection.getProfessionalResources()}`,
          crisis: false,
          concernLevel: 'high',
          suggestProfessionalHelp: true
        };
      }

      // 3) update memory store
      ethicalMemorySystem.processConversation(userId, message, adaptiveAnalysis);
      
      // 4) get memory insights
      const memoryInsights = ethicalMemorySystem.getInsights(userId);
      
      // 5) if user asks for professional help resources
      if (crisisDetection.isSeekingHelp(message)) {
        return {
          response: `I'm glad you're considering professional support. That's a positive step. Here are some resources that can help you connect with mental health professionals:\n\n${crisisDetection.getProfessionalResources()}\n\nIn the meantime, I'm here to listen and support you. What's been on your mind?`,
          crisis: false,
          professionalHelpSuggested: true,
          adaptiveContext: adaptiveAnalysis
        };
      }

      // 6) generate response
      const response = await this.generateResponse(
        message, 
        conversationHistory, 
        adaptiveAnalysis,
        memoryInsights
      );

      // 7) add coping strategies if it fits
      const strategies = this.shouldProvideCopingStrategies(message, adaptiveAnalysis) ? 
        this.getCopingStrategiesForMessage(message, adaptiveAnalysis) : null;

      // 8) decide if reflection should be offered
      const shouldOfferReflection = this.shouldOfferReflection(userId, memoryInsights);

      return {
        response: response,
        crisis: false,
        copingStrategies: strategies,
        encouragement: this.getEncouragement(),
        adaptiveContext: {
          intent: adaptiveAnalysis.intent,
          emotionalState: adaptiveAnalysis.emotionalState.primary,
          distressLevel: adaptiveAnalysis.distressLevel
        },
        reflectionAvailable: shouldOfferReflection
      };

    } catch (error) {
      console.error('Error in processMessage:', error);
      return {
        response: "I apologize, but I'm having trouble processing your message right now. Please know that your feelings are important. If you're in crisis, please reach out to a crisis hotline immediately. Otherwise, I'm here when you're ready to try again.",
        crisis: false,
        error: true
      };
    }
  }

  /**
   * Generate AI response (with adaptive context and fallback)
   */
  async generateResponse(message, conversationHistory, adaptiveAnalysis, memoryInsights) {
    const lowerMessage = message.toLowerCase();
    
    // Handle greetings with personalized responses
    if (this.isGreeting(lowerMessage)) {
      return this.generatePersonalizedGreeting(memoryInsights);
    }

    // Try to get AI-generated response with enhanced context
    try {
      // Build enhanced prompt with adaptive context
      const enhancedPrompt = adaptiveResponseEngine.generateEnhancedPrompt(
        require('../utils/promptTemplates').systemPrompt,
        adaptiveAnalysis
      );
      
      // Add memory insights to context
      const contextWithMemory = this.buildContextWithMemory(
        conversationHistory,
        memoryInsights
      );
      
      const aiResponse = await aiService.generateResponse(
        message, 
        contextWithMemory,
        enhancedPrompt
      );
      
      if (aiResponse) {
        console.log('Using AI-generated response with adaptive context');
        return aiResponse;
      }
    } catch (error) {
      console.error('AI generation failed, using fallback:', error.message);
    }

    // Fallback to enhanced rule-based responses with adaptive context
    console.log('Using adaptive rule-based fallback response');
    return this.generateAdaptiveRuleBasedResponse(
      message, 
      lowerMessage, 
      conversationHistory,
      adaptiveAnalysis,
      memoryInsights
    );
  }

  /**
   * Generate adaptive rule-based response (fallback with context)
   */
  generateAdaptiveRuleBasedResponse(message, lowerMessage, conversationHistory, adaptiveAnalysis, memoryInsights) {
    const { intent, emotionalState, responseStrategy } = adaptiveAnalysis;
    
    // Build contextual response based on intent
    let response = '';
    
    // Start with appropriate validation based on intent
    if (intent === 'venting') {
      response += "I hear you. Sometimes we just need to express what we're feeling. ";
    } else if (intent === 'advice') {
      response += getRandomItem(responseTemplates.validation) + ' ';
    } else if (intent === 'reflection') {
      response += "Those are important questions to explore. ";
    } else {
      response += getRandomItem(responseTemplates.validation);
    }
    
    // Add memory-aware context
    if (memoryInsights.sessionContext.isReturningUser) {
      const topTheme = memoryInsights.recurringThemes[0];
      if (topTheme) {
        response += `I notice ${this.humanizeTheme(topTheme.theme)} continues to be important to you. `;
      }
    }
    
    // Add conversation history context
    if (conversationHistory && conversationHistory.length > 0) {
      const lastUserMessage = conversationHistory
        .slice()
        .reverse()
        .find(msg => msg.role === 'user');
      
      if (lastUserMessage) {
        response += '\n\nI remember you mentioned earlier about your concerns. ';
      }
    }
    
    // Add emotional state response tailored to intent
    response += '\n\n' + this.getAdaptiveContextualResponse(
      emotionalState.primary,
      intent,
      lowerMessage,
      message,
      responseStrategy
    );
    
    // Add professional help suggestion for serious concerns
    if (emotionalState.intensity === 'high' || adaptiveAnalysis.distressLevel === 'high') {
      response += `\n\n${getRandomItem(responseTemplates.professionalHelp)}`;
    }

    return response;
  }
  
  /**
   * Generate personalized greeting based on memory
   */
  generatePersonalizedGreeting(memoryInsights) {
    let greeting = getRandomItem(responseTemplates.greeting);
    
    if (memoryInsights.sessionContext.isReturningUser) {
      const daysSince = memoryInsights.sessionContext.daysSinceLastSession;
      
      if (daysSince > 7) {
        greeting = "Welcome back! It's been a while. How have you been?";
      } else if (daysSince > 1) {
        greeting = "Hello again! How are things going for you?";
      } else {
        greeting = "Hi there! Good to see you again. What's on your mind today?";
      }
    }
    
    return greeting;
  }
  
  /**
   * Build context with memory insights
   */
  buildContextWithMemory(conversationHistory, memoryInsights) {
    const contextMessages = [...conversationHistory];
    
    // Add memory context as system message if user is returning
    if (memoryInsights.sessionContext.isReturningUser) {
      const memoryContext = {
        role: 'system',
        content: `Context: This user has been engaging regularly. Their emotional patterns suggest ${memoryInsights.emotionalTrends.mostFrequent || 'varied experiences'}. Be mindful of their journey.`
      };
      contextMessages.unshift(memoryContext);
    }
    
    return contextMessages;
  }
  
  /**
   * Get adaptive contextual response
   */
  getAdaptiveContextualResponse(emotion, intent, lowerMessage, originalMessage, responseStrategy) {
    const hasSpecificConcern = originalMessage.length > 50;
    
    // Tailor response based on intent and emotion
    if (intent === 'venting') {
      return this.getVentingResponse(emotion, hasSpecificConcern, originalMessage);
    } else if (intent === 'advice') {
      return this.getAdviceResponse(emotion, hasSpecificConcern, originalMessage);
    } else if (intent === 'reflection') {
      return this.getReflectiveResponse(emotion, hasSpecificConcern, originalMessage);
    } else {
      // Use original contextual response
      return this.getContextualResponse(emotion, lowerMessage, originalMessage);
    }
  }
  
  /**
   * Get venting-focused response
   */
  getVentingResponse(emotion, hasSpecificConcern, message) {
    if (hasSpecificConcern) {
      return `What you're sharing sounds really difficult. It's completely valid to feel this way, and it's important that you're expressing these feelings rather than keeping them bottled up. I'm here to listen without judgment.`;
    }
    return `I'm here to listen. Sometimes we just need a space to let it all out, and that's okay. Your feelings are valid.`;
  }
  
  /**
   * Get advice-focused response
   */
  getAdviceResponse(emotion, hasSpecificConcern, message) {
    if (hasSpecificConcern) {
      return `I understand you're looking for guidance on this. While I can offer some general suggestions, remember that you know your situation best. What feels most pressing to address right now?`;
    }
    return `I'd like to help. Can you tell me more about what specifically you're hoping to work through? That will help me provide more relevant suggestions.`;
  }
  
  /**
   * Get reflective response
   */
  getReflectiveResponse(emotion, hasSpecificConcern, message) {
    if (hasSpecificConcern) {
      return `Those are thoughtful questions you're exploring. Sometimes understanding our experiences takes time and patience. What do you think might be at the heart of these feelings?`;
    }
    return `Reflection is a valuable process. What aspects of this are you most curious about understanding better?`;
  }
  
  /**
   * Humanize theme for display
   */
  humanizeTheme(theme) {
    const humanNames = {
      work_stress: 'work and career',
      relationship: 'relationships',
      health: 'health',
      financial: 'financial matters',
      academic: 'academic life',
      self_esteem: 'self-worth',
      social: 'social connections',
      future: 'future planning'
    };
    return humanNames[theme] || theme;
  }

  /**
   * Detect emotional state from message
   */
  detectEmotionalState(message) {
    const anxietyKeywords = ['anxious', 'anxiety', 'worried', 'nervous', 'panic', 'fear', 'scared'];
    const depressionKeywords = ['depressed', 'sad', 'hopeless', 'empty', 'numb', 'worthless', 'lonely'];
    const stressKeywords = ['stressed', 'overwhelmed', 'pressure', 'exhausted', 'burned out'];
    const angerKeywords = ['angry', 'frustrated', 'irritated', 'mad', 'furious'];

    if (anxietyKeywords.some(kw => message.includes(kw))) return 'anxiety';
    if (depressionKeywords.some(kw => message.includes(kw))) return 'depression';
    if (stressKeywords.some(kw => message.includes(kw))) return 'stress';
    if (angerKeywords.some(kw => message.includes(kw))) return 'anger';
    
    return 'general';
  }

  /**
   * Get contextual response based on emotional state
   */
  getContextualResponse(emotionalState, lowerMessage, originalMessage) {
    // Try to extract specific details from the message
    const hasSpecificConcern = originalMessage.length > 50;
    
    const responses = {
      anxiety: hasSpecificConcern 
        ? `I can hear the anxiety in what you're sharing. It's completely understandable to feel this way given what you're going through. Anxiety often shows up when we care deeply about something or someone. You're taking a brave step by talking about it, and that matters.`
        : "Anxiety can feel overwhelming, but you're taking a positive step by talking about it. Remember that anxiety is your body's way of trying to protect you, even when it feels uncomfortable. You have the strength to work through this.",
      
      depression: hasSpecificConcern
        ? `I'm truly sorry you're experiencing this. What you're describing sounds really difficult, and I want you to know that your feelings are valid. Depression can make everything feel heavy, but please remember that these feelings, while very real right now, don't define who you are. You deserve support and compassion.`
        : "I'm sorry you're going through this. Depression can make everything feel heavy and difficult, but please know that these feelings, while very real, don't define you. You deserve support and care. Have you been able to talk to anyone else about how you're feeling?",
      
      stress: hasSpecificConcern
        ? `It sounds like you're dealing with a lot right now, and that stress is really weighing on you. What you're experiencing is valid - stress can be exhausting both mentally and physically. It's important that you're acknowledging what you're going through rather than just pushing through it.`
        : "It sounds like you're carrying a lot right now. Stress can be exhausting, both mentally and physically. It's important to acknowledge what you're going through. What's been the biggest source of stress for you lately?",
      
      anger: hasSpecificConcern
        ? `I hear the frustration and anger in what you're sharing. Those are completely valid emotions, and it's actually healthy that you're expressing them rather than bottling them up. Sometimes anger is our way of recognizing that something isn't right or that a boundary has been crossed.`
        : "I hear that you're feeling angry or frustrated. Those are valid emotions, and it's okay to feel them. Sometimes anger is telling us that something needs to change or that a boundary has been crossed. What's been triggering these feelings?",
      
      general: hasSpecificConcern
        ? `Thank you for trusting me with what you're going through. I can tell this is important to you, and I want you to know that I'm here to listen without judgment. Your feelings and experiences matter.`
        : "Thank you for sharing what's on your mind. I'm here to listen without judgment. Your feelings and experiences are important. Would you like to tell me more about what you're going through?"
    };

    return responses[emotionalState] || responses.general;
  }

  /**
   * Check if message is a greeting
   */
  isGreeting(message) {
    const greetings = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'greetings'];
    return greetings.some(greeting => message.startsWith(greeting));
  }

  /**
   * Determine if coping strategies should be provided
   */
  shouldProvideCopingStrategies(message, adaptiveAnalysis) {
    const lowerMessage = message.toLowerCase();
    const strategiesKeywords = [
      'what can i do',
      'how can i',
      'help me',
      'what should i',
      'coping',
      'strategies',
      'techniques',
      'exercises'
    ];
    
    // Provide strategies if explicitly requested or if intent is advice
    return strategiesKeywords.some(kw => lowerMessage.includes(kw)) || 
           adaptiveAnalysis.intent === 'advice';
  }

  /**
   * Get relevant coping strategies based on adaptive analysis
   */
  getCopingStrategiesForMessage(message, adaptiveAnalysis) {
    const emotion = adaptiveAnalysis.emotionalState.primary;
    const category = emotion === 'neutral' ? 'general' : emotion;
    return getCopingStrategies(category, 3);
  }
  
  /**
   * Determine if reflection should be offered
   */
  shouldOfferReflection(userId, memoryInsights) {
    // Offer reflection after sufficient engagement
    return memoryInsights.sessionContext.isReturningUser && 
           memoryInsights.sessionContext.daysSinceLastSession >= 7;
  }
  
  /**
   * Get user reflection
   */
  getUserReflection(userId) {
    return reflectionTrack.generateReflection(userId, ethicalMemorySystem);
  }
  
  /**
   * Get periodic summary
   */
  getPeriodicSummary(userId, period = 'medium') {
    return reflectionTrack.generatePeriodicSummary(userId, period, ethicalMemorySystem);
  }

  /**
   * Get random encouragement message
   */
  getEncouragement() {
    const encouragements = [
      "Remember, seeking support is a sign of strength.",
      "You're taking positive steps by being here.",
      "Your feelings are valid and you deserve support.",
      "It's okay to not be okay. You're not alone.",
      "Small steps forward are still progress.",
      "Be patient and compassionate with yourself."
    ];
    
    return getRandomItem(encouragements);
  }
}

module.exports = new ChatService();
