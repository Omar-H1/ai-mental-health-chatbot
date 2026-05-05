// AI Service - Integrates with free AI providers for contextual responses
const axios = require('axios');
const { buildContextPrompt, systemPrompt } = require('../utils/promptTemplates');
const aiConfig = require('../config/ai.config');
const logger = require('../utils/logger');

class AIService {
  constructor() {
    this.requestTimeout = 15000; // 15 seconds
    this.initializeProviders();
  }

  /**
   * Initialize providers with current environment variables
   */
  initializeProviders() {
    this.providers = {
      groq: {
        url: 'https://api.groq.com/openai/v1/chat/completions',
        model: 'llama-3.3-70b-versatile', // Updated to current model
        enabled: !!process.env.GROQ_API_KEY
      },
      togetherai: {
        url: 'https://api.together.xyz/v1/chat/completions',
        model: 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo', // Updated to serverless model
        enabled: !!process.env.TOGETHER_API_KEY
      },
      huggingface: {
        url: 'https://api-inference.huggingface.co/models/microsoft/DialoGPT-large',
        enabled: true // Free tier available (fallback)
      }
    };

    this.currentProvider = this.selectProvider();
  }

  /**
   * Select the best available provider
   */
  selectProvider() {
    // Prioritize providers with API keys
    if (this.providers.groq.enabled) {
  logger.info('Selected provider: Groq (API key configured)');
      return 'groq';
    }
    if (this.providers.togetherai.enabled) {
  logger.info('Selected provider: Together AI (API key configured)');
      return 'togetherai';
    }
    // Hugging Face as last resort (free but less reliable)
  logger.info('Selected provider: Hugging Face (fallback, no API key required)');
    return 'huggingface';
  }

  /**
   * Generate AI response with context
   */
  async generateResponse(userMessage, conversationHistory = []) {
    try {
      // Try primary provider
      const response = await this.callProvider(
        this.currentProvider,
        userMessage,
        conversationHistory
      );
      
      if (response) {
        return this.sanitizeResponse(response);
      }

      // Fallback to other providers
      console.log(`Primary provider ${this.currentProvider} failed, trying fallbacks...`);
      return await this.tryFallbackProviders(userMessage, conversationHistory);

    } catch (error) {
  logger.error('AI Service error:', error.message);
      return null; // Will trigger rule-based fallback in chatService
    }
  }

  /**
   * Call specific AI provider
   */
  async callProvider(providerName, userMessage, conversationHistory) {
    const provider = this.providers[providerName];
    
    if (!provider || !provider.enabled) {
      return null;
    }

    try {
      switch (providerName) {
        case 'groq':
          return await this.callGroq(userMessage, conversationHistory);
        case 'togetherai':
          return await this.callTogetherAI(userMessage, conversationHistory);
        case 'huggingface':
          return await this.callHuggingFace(userMessage, conversationHistory);
        default:
          return null;
      }
    } catch (error) {
  logger.error(`${providerName} error:`, error.message);
      return null;
    }
  }

  /**
   * Call Groq API (OpenAI-compatible, free)
   */
  async callGroq(userMessage, conversationHistory) {
    const messages = this.buildMessages(userMessage, conversationHistory);
    
    const response = await axios.post(
      this.providers.groq.url,
      {
        model: this.providers.groq.model,
        messages: messages,
        temperature: 0.7,
        max_tokens: 500,
        top_p: 0.9
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: this.requestTimeout
      }
    );

    return response.data.choices[0].message.content;
  }

  /**
   * Call Together AI API (free tier)
   */
  async callTogetherAI(userMessage, conversationHistory) {
    const messages = this.buildMessages(userMessage, conversationHistory);
    
    const response = await axios.post(
      this.providers.togetherai.url,
      {
        model: this.providers.togetherai.model,
        messages: messages,
        temperature: 0.7,
        max_tokens: 500,
        top_p: 0.9
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.TOGETHER_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: this.requestTimeout
      }
    );

    return response.data.choices[0].message.content;
  }

  /**
   * Call Hugging Face Inference API (free)
   */
  async callHuggingFace(userMessage, conversationHistory) {
    // Build context from history
    const context = this.buildHuggingFaceContext(conversationHistory);
    const fullPrompt = context ? `${context}\nUser: ${userMessage}\nAssistant:` : userMessage;

    const headers = {
      'Content-Type': 'application/json'
    };

    // Add API key if available (optional for public models)
    if (process.env.HUGGING_FACE_API_KEY) {
      headers['Authorization'] = `Bearer ${process.env.HUGGING_FACE_API_KEY}`;
    }

    const response = await axios.post(
      this.providers.huggingface.url,
      {
        inputs: fullPrompt,
        parameters: {
          max_length: 500,
          temperature: 0.8,
          top_p: 0.9,
          do_sample: true,
          return_full_text: false
        }
      },
      {
        headers: headers,
        timeout: this.requestTimeout
      }
    );

    // Handle different response formats
    if (Array.isArray(response.data)) {
      return response.data[0].generated_text;
    } else if (response.data.generated_text) {
      return response.data.generated_text;
    }

    return null;
  }

  /**
   * Build messages array for OpenAI-compatible APIs
   */
  buildMessages(userMessage, conversationHistory) {
    const messages = [
      {
        role: 'system',
        content: systemPrompt
      }
    ];

    // Add recent conversation history (last 6 messages)
    const recentHistory = conversationHistory.slice(-6);
    for (const msg of recentHistory) {
      messages.push({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content
      });
    }

    // Add current user message
    messages.push({
      role: 'user',
      content: userMessage
    });

    return messages;
  }

  /**
   * Build context string for Hugging Face
   */
  buildHuggingFaceContext(conversationHistory) {
    if (!conversationHistory || conversationHistory.length === 0) {
      return '';
    }

    const recentHistory = conversationHistory.slice(-4);
    return recentHistory
      .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n');
  }

  /**
   * Try fallback providers in order
   */
  async tryFallbackProviders(userMessage, conversationHistory) {
    const providers = ['groq', 'togetherai', 'huggingface'];
    
    for (const provider of providers) {
      if (provider === this.currentProvider) continue;
      
      const response = await this.callProvider(provider, userMessage, conversationHistory);
      if (response) {
        console.log(`Fallback successful with ${provider}`);
        return this.sanitizeResponse(response);
      }
    }

    return null;
  }

  /**
   * Sanitize and validate AI response
   */
  sanitizeResponse(response) {
    if (!response || typeof response !== 'string') {
      return null;
    }

    // Remove any potential harmful content
    let sanitized = response.trim();

    // Remove common AI artifacts
    sanitized = sanitized.replace(/^(Assistant:|AI:|Bot:)\s*/i, '');
    sanitized = sanitized.replace(/\[.*?\]/g, ''); // Remove [tags]
    
    // Ensure response isn't too short or too long
    if (sanitized.length < 10) {
      return null;
    }

    if (sanitized.length > 1000) {
      sanitized = sanitized.substring(0, 1000) + '...';
    }

    // Check for inappropriate content (basic filter)
    const inappropriatePatterns = [
      /\bdiagnose\b/i,
      /\bprescribe\b/i,
      /\bmedication dosage\b/i
    ];

    for (const pattern of inappropriatePatterns) {
      if (pattern.test(sanitized)) {
        console.warn('AI response contained inappropriate content, filtering...');
        return null;
      }
    }

    return sanitized;
  }

  /**
   * Check if AI service is available
   */
  isAvailable() {
    return Object.values(this.providers).some(p => p.enabled);
  }

  /**
   * Get current provider info
   */
  getProviderInfo() {
    return {
      current: this.currentProvider,
      available: Object.entries(this.providers)
        .filter(([_, config]) => config.enabled)
        .map(([name, _]) => name)
    };
  }
}

module.exports = new AIService();
