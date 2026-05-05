// AI settings for chat and safety

module.exports = {
  // Primary inference provider
  huggingFace: {
    apiUrl: 'https://api-inference.huggingface.co/models/microsoft/DialoGPT-large',
    apiKey: process.env.HUGGING_FACE_API_KEY || '',
    model: 'microsoft/DialoGPT-large',
    maxTokens: 150,
    temperature: 0.8,
    topP: 0.9,
  },

  // Fallback response path if provider fails
  fallbackEnabled: true,

  // Context window used for reply generation
  conversation: {
    maxHistoryLength: 10,
    contextWindow: 5,
  },

  // Output length and timeout guardrails
  response: {
    maxLength: 500,
    minLength: 20,
    timeout: 10000,
  },

  // Risk keyword tiers for crisis screening
  crisis: {
    enabled: true,
    keywords: {
      high: [
        'suicide', 
        'kill myself', 
        'end my life', 
        'want to die', 
        'better off dead',
        'don\'t want to live',
        'want to be dead',
        'end it all',
        'take my life'
      ],
      medium: [
        'self harm', 
        'hurt myself', 
        'cutting', 
        'overdose', 
        'can\'t go on',
        'no reason to live',
        'life isn\'t worth',
        'everyone would be better'
      ],
      low: [
        'hopeless', 
        'worthless', 
        'give up', 
        'no point', 
        'can\'t take it',
        'unbearable',
        'can\'t cope'
      ]
    }
  }
};
