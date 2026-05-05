// Conversation History Manager
// Manages conversation context for each user session

class ConversationManager {
  constructor() {
    this.conversations = new Map();
    this.maxHistoryLength = 20; // Keep last 20 messages
    this.sessionTimeout = 30 * 60 * 1000; // 30 minutes
  }

  /**
   * Add a message to user's conversation history
   */
  addMessage(userId, role, content) {
    if (!this.conversations.has(userId)) {
      this.conversations.set(userId, {
        messages: [],
        lastActivity: Date.now(),
        startTime: Date.now()
      });
    }

    const conversation = this.conversations.get(userId);
    conversation.messages.push({
      role,
      content,
      timestamp: Date.now()
    });

    // Keep only recent messages
    if (conversation.messages.length > this.maxHistoryLength) {
      conversation.messages = conversation.messages.slice(-this.maxHistoryLength);
    }

    conversation.lastActivity = Date.now();
  }

  /**
   * Get conversation history for a user
   */
  getHistory(userId, limit = null) {
    if (!this.conversations.has(userId)) {
      return [];
    }

    const conversation = this.conversations.get(userId);
    
    // Check if session has timed out
    if (Date.now() - conversation.lastActivity > this.sessionTimeout) {
      this.clearHistory(userId);
      return [];
    }

    const messages = conversation.messages;
    return limit ? messages.slice(-limit) : messages;
  }

  /**
   * Get formatted history for AI context
   */
  getFormattedHistory(userId, limit = 6) {
    const history = this.getHistory(userId, limit);
    return history.map(msg => ({
      role: msg.role,
      content: msg.content
    }));
  }

  /**
   * Clear conversation history for a user
   */
  clearHistory(userId) {
    this.conversations.delete(userId);
  }

  /**
   * Get conversation statistics
   */
  getStats(userId) {
    if (!this.conversations.has(userId)) {
      return null;
    }

    const conversation = this.conversations.get(userId);
    const duration = Date.now() - conversation.startTime;
    const messageCount = conversation.messages.length;

    return {
      messageCount,
      duration: Math.floor(duration / 1000), // in seconds
      lastActivity: new Date(conversation.lastActivity).toISOString()
    };
  }

  /**
   * Clean up old conversations (run periodically)
   */
  cleanup() {
    const now = Date.now();
    for (const [userId, conversation] of this.conversations.entries()) {
      if (now - conversation.lastActivity > this.sessionTimeout) {
        this.conversations.delete(userId);
      }
    }
  }

  /**
   * Get active conversation count
   */
  getActiveCount() {
    return this.conversations.size;
  }
}

// Create singleton instance
const conversationManager = new ConversationManager();

// Run cleanup every 10 minutes
setInterval(() => {
  conversationManager.cleanup();
}, 10 * 60 * 1000);

module.exports = conversationManager;
