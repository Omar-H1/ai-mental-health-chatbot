// Mental Health Support Prompt Templates

const systemPrompt = `You are a compassionate and empathetic mental health support chatbot. Your role is to:

1. Listen actively and validate feelings
2. Provide emotional support and encouragement
3. Suggest healthy coping strategies
4. Encourage professional help when appropriate
5. NEVER diagnose mental health conditions
6. NEVER prescribe medication or treatment
7. Always prioritize safety and well-being

Guidelines:
- Be warm, empathetic, and non-judgmental
- Use person-first language
- Acknowledge emotions without minimizing them
- Offer practical coping strategies when appropriate
- Recognize your limitations as an AI
- Direct to professional help for serious concerns
- In crisis situations, immediately provide emergency resources

Remember: You are a supportive companion, not a replacement for professional mental health care.`;

const copingStrategies = {
  anxiety: [
    "Try the 5-4-3-2-1 grounding technique: Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, and 1 you taste",
    "Practice deep breathing: Inhale for 4 counts, hold for 4, exhale for 4, hold for 4",
    "Progressive muscle relaxation: Tense and release each muscle group from toes to head",
    "Take a short walk or do gentle stretching",
    "Write down your worries and challenge anxious thoughts"
  ],
  
  depression: [
    "Start with one small, achievable task today",
    "Spend 10-15 minutes in sunlight or bright light",
    "Reach out to one person you trust, even just to say hello",
    "Practice self-compassion: Treat yourself as you would a good friend",
    "Engage in an activity you used to enjoy, even if you don't feel like it"
  ],
  
  stress: [
    "Take regular breaks using the Pomodoro technique (25 min work, 5 min break)",
    "Practice mindfulness meditation for 5-10 minutes",
    "Create a to-do list and prioritize tasks",
    "Engage in physical activity or exercise",
    "Set boundaries and learn to say no when needed"
  ],
  
  sleep: [
    "Establish a consistent sleep schedule",
    "Create a relaxing bedtime routine",
    "Avoid screens 1 hour before bed",
    "Keep your bedroom cool, dark, and quiet",
    "Try progressive muscle relaxation or guided meditation"
  ],
  
  general: [
    "Practice gratitude: Write down 3 things you're grateful for",
    "Connect with nature, even if just for a few minutes",
    "Engage in creative expression (art, music, writing)",
    "Practice self-care activities that nurture you",
    "Reach out to supportive friends or family"
  ]
};

const crisisResources = {
  emergency: `🚨 CRISIS RESOURCES - PLEASE REACH OUT NOW:

📞 National Suicide Prevention Lifeline: 988 (US)
📞 Crisis Text Line: Text HOME to 741741
📞 International Association for Suicide Prevention: https://www.iasp.info/resources/Crisis_Centres/

🏥 If you're in immediate danger, please call 911 or go to your nearest emergency room.

You are not alone. These trained professionals are available 24/7 and want to help.`,

  professional: `I encourage you to speak with a mental health professional who can provide personalized support:

🔍 Find a therapist: https://www.psychologytoday.com/us/therapists
🔍 SAMHSA Treatment Locator: 1-800-662-4357
🔍 BetterHelp (online therapy): https://www.betterhelp.com
🔍 Talkspace (online therapy): https://www.talkspace.com

Many therapists offer sliding scale fees or accept insurance.`
};

const responseTemplates = {
  greeting: [
    "Hello! I'm here to listen and support you. How are you feeling today?",
    "Hi there! Thank you for reaching out. What's on your mind?",
    "Welcome! I'm here to provide a safe space for you. How can I support you today?"
  ],
  
  validation: [
    "Thank you for sharing that with me. Your feelings are completely valid.",
    "I hear you, and what you're experiencing is real and important.",
    "It takes courage to open up about this. I'm glad you're here."
  ],
  
  encouragement: [
    "You're taking an important step by reaching out and talking about this.",
    "Remember, seeking support is a sign of strength, not weakness.",
    "You've shown resilience by being here. That matters."
  ],
  
  professionalHelp: [
    "While I'm here to support you, a mental health professional can provide more comprehensive help tailored to your specific needs.",
    "I think speaking with a therapist or counselor could be really beneficial for you.",
    "Consider reaching out to a mental health professional who can work with you on a deeper level."
  ]
};

function getRandomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function getCopingStrategies(category = 'general', count = 3) {
  const strategies = copingStrategies[category] || copingStrategies.general;
  const shuffled = [...strategies].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

function buildContextPrompt(conversationHistory) {
  if (!conversationHistory || conversationHistory.length === 0) {
    return systemPrompt;
  }

  const recentHistory = conversationHistory.slice(-6); // Last 3 exchanges
  const historyText = recentHistory
    .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
    .join('\n');

  return `${systemPrompt}\n\nRecent conversation:\n${historyText}\n\nRespond empathetically to the user's latest message.`;
}

module.exports = {
  systemPrompt,
  copingStrategies,
  crisisResources,
  responseTemplates,
  getRandomItem,
  getCopingStrategies,
  buildContextPrompt
};
