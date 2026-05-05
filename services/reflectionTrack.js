// tracks reflection summaries over time

class ReflectionNotes {
  constructor() {
    this.reflectionPeriods = {
      short: 7,    // 7 days
      medium: 30,  // 30 days
      long: 90     // 90 days
    };
  }

  // build reflection data for user
  generateReflection(userId, ethicalMemory) {
    const insights = ethicalMemory.getInsights(userId);
    const profile = ethicalMemory.getProfile(userId);
    
    // skip if user is still very new
    if (profile.sessionMetadata.totalSessions < 5) {
      return {
        available: false,
        message: "Keep sharing your thoughts. Reflections will become available as we learn more about your journey together."
      };
    }
    
    const reflection = {
      available: true,
      timestamp: Date.now(),
      sections: {
        emotionalJourney: this.reflectOnEmotionalJourney(insights, profile),
        recurringThemes: this.reflectOnThemes(insights),
        copingEvolution: this.reflectOnCoping(insights, profile),
        languageShifts: this.reflectOnLanguage(insights, profile),
        strengthsObserved: this.identifyStrengths(insights, profile)
      },
      encouragement: this.generateEncouragement(insights)
    };
    
    return reflection;
  }

  // emotional journey section
  reflectOnEmotionalJourney(insights, profile) {
    const trends = insights.emotionalTrends;
    const reflection = {
      observation: '',
      patterns: [],
      growth: ''
    };
    
    // main observation
    if (trends.mostFrequent) {
      const emotionName = this.humanizeEmotion(trends.mostFrequent);
      reflection.observation = `Over our conversations, ${emotionName} has been a significant part of your experience. `;
      
      // add intensity context
      const avgIntensity = trends.averageIntensity[trends.mostFrequent];
      if (avgIntensity) {
        if (avgIntensity > 2.5) {
          reflection.observation += `These feelings have often been intense, which shows how deeply you're experiencing things.`;
        } else if (avgIntensity < 1.5) {
          reflection.observation += `You've been managing these feelings with awareness and care.`;
        } else {
          reflection.observation += `You've been navigating these feelings with varying intensity.`;
        }
      }
    }
    
    // top patterns
    const emotionFrequencies = Array.from(profile.emotionalPatterns.primary.entries())
      .sort((a, b) => b[1] - a[1]);
    
    if (emotionFrequencies.length > 1) {
      reflection.patterns = emotionFrequencies.slice(0, 3).map(([emotion, freq]) => ({
        emotion: this.humanizeEmotion(emotion),
        frequency: freq,
        insight: this.getEmotionInsight(emotion, freq, profile.sessionMetadata.totalSessions)
      }));
    }
    
    // growth note
    if (trends.recentShift === 'improving') {
      reflection.growth = "There's been a noticeable shift in your recent expressions. Your language suggests you're finding ways to navigate challenges more effectively.";
    } else if (trends.recentShift === 'declining') {
      reflection.growth = "Recent conversations suggest you might be facing increased challenges. Remember, reaching out is a sign of strength, and support is available.";
    } else {
      reflection.growth = "Your emotional expression has remained relatively consistent, showing a steady approach to processing your experiences.";
    }
    
    return reflection;
  }

  /**
   * Reflect on recurring themes
   */
  reflectOnThemes(insights) {
    const themes = insights.recurringThemes;
    
    if (themes.length === 0) {
      return {
        observation: "You've shared a variety of experiences, each unique in its own way.",
        themes: []
      };
    }
    
    const reflection = {
      observation: '',
      themes: [],
      connection: ''
    };
    
    // Main observation
    if (themes.length === 1) {
      reflection.observation = `${this.humanizeTheme(themes[0].theme)} has been a central focus in our conversations. `;
    } else {
      const themeNames = themes.map(t => this.humanizeTheme(t.theme)).join(', ');
      reflection.observation = `Several areas have emerged as important: ${themeNames}. `;
    }
    
    // Detail each theme
    reflection.themes = themes.map(theme => ({
      name: this.humanizeTheme(theme.theme),
      insight: this.getThemeInsight(theme.theme),
      frequency: theme.frequency
    }));
    
    // Connection between themes
    if (themes.length > 1) {
      reflection.connection = this.findThemeConnections(themes);
    }
    
    return reflection;
  }

  /**
   * Reflect on coping evolution
   */
  reflectOnCoping(insights, profile) {
    const copingStrategies = insights.progressIndicators.copingStrategies;
    
    if (copingStrategies.length === 0) {
      return {
        observation: "As you continue your journey, you may discover various ways to support yourself through challenges.",
        strategies: [],
        encouragement: "Exploring different coping strategies is a valuable part of personal growth."
      };
    }
    
    const reflection = {
      observation: '',
      strategies: [],
      evolution: '',
      encouragement: ''
    };
    
    // Observation
    if (copingStrategies.length === 1) {
      reflection.observation = `You've mentioned using ${this.humanizeCoping(copingStrategies[0])} as a way to support yourself. `;
    } else {
      reflection.observation = `You've explored multiple ways to support yourself, including ${copingStrategies.map(s => this.humanizeCoping(s)).join(', ')}. `;
    }
    
    // Detail strategies
    reflection.strategies = copingStrategies.map(strategy => ({
      name: this.humanizeCoping(strategy),
      insight: this.getCopingInsight(strategy)
    }));
    
    // Evolution
    if (copingStrategies.length > 2) {
      reflection.evolution = "Your willingness to try different approaches shows adaptability and self-awareness. This variety in coping strategies is a strength.";
    } else if (copingStrategies.length > 0) {
      reflection.evolution = "Having go-to strategies is valuable. As you continue, you might discover additional approaches that resonate with you.";
    }
    
    // Encouragement
    reflection.encouragement = "Each step you take to care for yourself matters, no matter how small it might seem.";
    
    return reflection;
  }

  /**
   * Reflect on language shifts
   */
  reflectOnLanguage(insights, profile) {
    const languageEvolution = insights.progressIndicators.languageEvolution;
    const shifts = profile.progressIndicators.languageShifts;
    
    if (shifts.length < 5) {
      return {
        observation: "As we continue our conversations, patterns in how you express yourself will become clearer.",
        available: false
      };
    }
    
    const reflection = {
      observation: '',
      trend: '',
      examples: [],
      meaning: '',
      available: true
    };
    
    // Overall trend
    switch (languageEvolution) {
      case 'improving':
        reflection.observation = "There's been a noticeable evolution in how you express yourself. ";
        reflection.trend = "Your language has gradually shifted toward more hopeful and action-oriented expressions. This doesn't mean challenges have disappeared, but it suggests you're finding new ways to frame and approach them.";
        break;
        
      case 'declining':
        reflection.observation = "Your recent expressions suggest you might be facing increased difficulties. ";
        reflection.trend = "It's important to acknowledge when things feel harder. This awareness itself is valuable, and reaching out for support shows strength.";
        break;
        
      case 'stable':
        reflection.observation = "Your way of expressing yourself has remained relatively consistent. ";
        reflection.trend = "This steadiness can reflect resilience and a stable approach to processing experiences.";
        break;
        
      default:
        reflection.observation = "You're in the early stages of your journey here. ";
        reflection.trend = "As we continue, we'll be able to observe how your expressions evolve over time.";
    }
    
    // Meaning
    reflection.meaning = "These patterns in language aren't about judging progress, but about noticing how you're experiencing and expressing your journey. Every expression is valid and important.";
    
    return reflection;
  }

  /**
   * Identify strengths observed
   */
  identifyStrengths(insights, profile) {
    const strengths = [];
    
    // Strength: Consistent engagement
    if (profile.sessionMetadata.totalSessions > 10) {
      strengths.push({
        strength: "Consistent Self-Reflection",
        observation: "You've shown up for yourself repeatedly, engaging in self-reflection and seeking support. This consistency is a powerful form of self-care."
      });
    }
    
    // Strength: Emotional awareness
    if (insights.emotionalTrends.mostFrequent) {
      strengths.push({
        strength: "Emotional Awareness",
        observation: "You're able to identify and articulate your emotions, which is a crucial skill for emotional well-being and growth."
      });
    }
    
    // Strength: Seeking support
    if (insights.progressIndicators.supportSeeking > 5) {
      strengths.push({
        strength: "Reaching Out",
        observation: "You've actively sought advice and support when needed. Recognizing when you need help and asking for it is a sign of wisdom and courage."
      });
    }
    
    // Strength: Coping diversity
    if (insights.progressIndicators.copingStrategies.length > 2) {
      strengths.push({
        strength: "Adaptive Coping",
        observation: "You've explored multiple ways to support yourself, showing flexibility and willingness to try different approaches."
      });
    }
    
    // Strength: Persistence through difficulty
    if (insights.emotionalTrends.recentShift === 'improving' || 
        insights.progressIndicators.languageEvolution === 'improving') {
      strengths.push({
        strength: "Resilience",
        observation: "Despite challenges, you've continued to engage with your experiences and seek growth. This persistence is remarkable."
      });
    }
    
    // Strength: Self-compassion indicators
    const hasPositiveShifts = profile.progressIndicators.languageShifts
      .filter(s => s.shift === 'positive').length > 0;
    
    if (hasPositiveShifts) {
      strengths.push({
        strength: "Capacity for Hope",
        observation: "Even in difficult moments, you've shown the ability to find glimmers of hope and possibility. This capacity is a valuable resource."
      });
    }
    
    return {
      identified: strengths,
      note: "These observations aren't about measuring success or failure. They're simply reflections of the strengths you've demonstrated in your journey."
    };
  }

  /**
   * Generate personalized encouragement
   */
  generateEncouragement(insights) {
    const messages = [];
    
    // Based on trend
    if (insights.progressIndicators.trend === 'positive_growth') {
      messages.push("The shifts in your journey are meaningful. Continue being gentle with yourself as you navigate forward.");
    } else if (insights.progressIndicators.trend === 'needs_support') {
      messages.push("Remember that difficult periods are part of the human experience. You don't have to navigate this alone.");
    } else {
      messages.push("Your journey is uniquely yours. There's no right pace or path—only what feels authentic to you.");
    }
    
    // Based on engagement
    messages.push("Thank you for trusting this space with your thoughts and feelings. Your willingness to reflect and grow is admirable.");
    
    // Universal encouragement
    messages.push("Growth isn't always linear, and that's okay. Every conversation, every moment of reflection, contributes to your journey.");
    
    return messages;
  }

  /**
   * Helper: Humanize emotion names
   */
  humanizeEmotion(emotion) {
    const humanNames = {
      anxiety: 'anxiety',
      depression: 'feelings of sadness or low mood',
      anger: 'anger or frustration',
      stress: 'stress',
      neutral: 'a balanced emotional state'
    };
    
    return humanNames[emotion] || emotion;
  }

  /**
   * Helper: Get emotion insight
   */
  getEmotionInsight(emotion, frequency, totalSessions) {
    const percentage = (frequency / totalSessions * 100).toFixed(0);
    return `Present in about ${percentage}% of our conversations`;
  }

  /**
   * Helper: Humanize theme names
   */
  humanizeTheme(theme) {
    const humanNames = {
      work_stress: 'work and career',
      relationship: 'relationships',
      health: 'health and well-being',
      financial: 'financial concerns',
      academic: 'academic life',
      self_esteem: 'self-worth and confidence',
      social: 'social connections',
      future: 'future planning and goals'
    };
    
    return humanNames[theme] || theme.replace(/_/g, ' ');
  }

  /**
   * Helper: Get theme insight
   */
  getThemeInsight(theme) {
    const insights = {
      work_stress: "Work-related challenges are common and valid. Finding balance is an ongoing process.",
      relationship: "Relationships shape our experiences deeply. Navigating them with awareness is important.",
      health: "Health concerns can be overwhelming. Taking care of yourself is a priority.",
      financial: "Financial stress affects many aspects of life. Seeking support and resources is wise.",
      academic: "Academic pressures are real. Remember that your worth isn't defined by grades or achievements.",
      self_esteem: "Self-worth is a journey, not a destination. Be patient and compassionate with yourself.",
      social: "Social connections matter for well-being. It's okay to need and seek meaningful connections.",
      future: "Thinking about the future shows hope and planning. Balance this with being present."
    };
    
    return insights[theme] || "This is an important area of your life that deserves attention and care.";
  }

  /**
   * Helper: Find connections between themes
   */
  findThemeConnections(themes) {
    const themeNames = themes.map(t => t.theme);
    
    // Common connections
    if (themeNames.includes('work_stress') && themeNames.includes('health')) {
      return "Work stress and health often influence each other. Addressing one can positively impact the other.";
    }
    
    if (themeNames.includes('self_esteem') && themeNames.includes('relationship')) {
      return "Self-worth and relationships are interconnected. How we see ourselves affects our connections with others.";
    }
    
    if (themeNames.includes('academic') && themeNames.includes('self_esteem')) {
      return "Academic experiences can significantly impact self-worth. Remember that you are more than your achievements.";
    }
    
    return "These areas of your life are interconnected, each influencing the others in meaningful ways.";
  }

  /**
   * Helper: Humanize coping strategy names
   */
  humanizeCoping(strategy) {
    const humanNames = {
      exercise: 'physical activity',
      meditation: 'meditation or mindfulness',
      social: 'connecting with others',
      creative: 'creative expression',
      professional: 'professional support',
      self_care: 'self-care practices'
    };
    
    return humanNames[strategy] || strategy.replace(/_/g, ' ');
  }

  /**
   * Helper: Get coping insight
   */
  getCopingInsight(strategy) {
    const insights = {
      exercise: "Physical activity can be powerful for mental health, helping to release tension and boost mood.",
      meditation: "Mindfulness practices help create space between thoughts and reactions, fostering calm and clarity.",
      social: "Connecting with others reminds us we're not alone and provides valuable support and perspective.",
      creative: "Creative expression offers a healthy outlet for emotions and can be deeply therapeutic.",
      professional: "Seeking professional support shows wisdom and self-awareness. It's a proactive step toward well-being.",
      self_care: "Self-care isn't selfish—it's essential. Taking time to nurture yourself replenishes your resources."
    };
    
    return insights[strategy] || "This approach shows your commitment to supporting yourself through challenges.";
  }

  /**
   * Generate periodic reflection summary
   */
  generatePeriodicSummary(userId, period, ethicalMemory) {
    const insights = ethicalMemory.getInsights(userId);
    const profile = ethicalMemory.getProfile(userId);
    
    const summary = {
      period: period,
      timeframe: this.getTimeframeDescription(period),
      available: profile.sessionMetadata.totalSessions >= 5,
      summary: ''
    };
    
    if (!summary.available) {
      summary.summary = "Continue your journey. Periodic reflections will become available as we learn more together.";
      return summary;
    }
    
    // Generate summary based on period
    summary.summary = this.buildPeriodicSummary(insights, profile, period);
    
    return summary;
  }

  /**
   * Get timeframe description
   */
  getTimeframeDescription(period) {
    const descriptions = {
      short: 'Past Week',
      medium: 'Past Month',
      long: 'Past Three Months'
    };
    
    return descriptions[period] || 'Recent Period';
  }

  /**
   * Build periodic summary
   */
  buildPeriodicSummary(insights, profile, period) {
    let summary = `Reflecting on your journey:\n\n`;
    
    // Emotional landscape
    if (insights.emotionalTrends.mostFrequent) {
      summary += `Your emotional landscape has been shaped by ${this.humanizeEmotion(insights.emotionalTrends.mostFrequent)}. `;
    }
    
    // Themes
    if (insights.recurringThemes.length > 0) {
      const themes = insights.recurringThemes.map(t => this.humanizeTheme(t.theme)).join(', ');
      summary += `Key areas of focus have included ${themes}. `;
    }
    
    // Progress
    if (insights.progressIndicators.trend === 'positive_growth') {
      summary += `\n\nThere are signs of positive shifts in how you're navigating challenges. `;
    } else if (insights.progressIndicators.trend === 'needs_support') {
      summary += `\n\nThis has been a challenging period. Remember that seeking support is a strength. `;
    }
    
    // Coping
    if (insights.progressIndicators.copingStrategies.length > 0) {
      summary += `You've been exploring ways to support yourself, which shows self-awareness and care. `;
    }
    
    summary += `\n\nYour journey is ongoing, and every step matters. Continue being compassionate with yourself.`;
    
    return summary;
  }
}

module.exports = new ReflectionNotes();
