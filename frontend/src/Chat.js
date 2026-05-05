import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Message from './components/Message';
import CrisisAlert from './components/CrisisAlert';
import TypingIndicator from './components/TypingIndicator';
import MoodTracker from './components/MoodTracker';
import BreathingExercise from './components/BreathingExercise';
import GroundingExercise from './components/GroundingExercise';
import MoodChart from './components/MoodChart';
import { useAuth } from './context/AuthContext';
import { useTheme } from './context/ThemeContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showCrisisAlert, setShowCrisisAlert] = useState(false);
  const [crisisInfo, setCrisisInfo] = useState(null);
  const [showMoodTracker, setShowMoodTracker] = useState(false);
  const [showBreathing, setShowBreathing] = useState(false);
  const [showGrounding, setShowGrounding] = useState(false);
  const [showMoodChart, setShowMoodChart] = useState(false);
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [sessionId] = useState(`session-${Date.now()}`);
  const [charCount, setCharCount] = useState(0);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const toolsMenuRef = useRef(null);

  const { user, logout, isAuthenticated, isGuest, exitGuestMode } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const navigate = useNavigate();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Close tools menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target)) {
        setShowToolsMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initial greeting
  useEffect(() => {
    const name = user?.name?.split(' ')[0] || '';
    const greeting = {
      id: Date.now(),
      role: 'assistant',
      content: isAuthenticated && name
        ? `Hello, ${name}! 💙 I'm here to provide a safe, supportive space for you. How are you feeling today?\n\nRemember, while I'm here to listen and support you, I'm not a replacement for professional mental health care. If you're ever in crisis, please call **988** immediately.`
        : `Hello! 💙 I'm here to provide a safe, supportive space for you. How are you feeling today?\n\nRemember, while I'm here to listen and support you, I'm not a replacement for professional mental health care.`,
      timestamp: new Date().toISOString()
    };
    setMessages([greeting]);
  }, [isAuthenticated, user]);

  const handleSend = async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput || isTyping) return;
    if (trimmedInput.length > 2000) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: trimmedInput,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setCharCount(0);
    setIsTyping(true);

    try {
      const response = await axios.post(`${API_URL}/chat`, {
        message: trimmedInput,
        sessionId,
        userId: user?.id
      });

      setTimeout(() => {
        const assistantMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          content: response.data.response,
          timestamp: new Date().toISOString(),
          crisis: response.data.crisis,
          crisisLevel: response.data.crisisLevel,
          copingStrategies: response.data.copingStrategies,
          encouragement: response.data.encouragement,
          emergencyResources: response.data.emergencyResources
        };

        setMessages(prev => [...prev, assistantMessage]);
        setIsTyping(false);

        if (response.data.crisis) {
          setCrisisInfo({
            level: response.data.crisisLevel,
            resources: response.data.emergencyResources
          });
          setShowCrisisAlert(true);
        }
      }, 800);

    } catch (error) {
      setIsTyping(false);
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: "I apologize, but I'm having trouble connecting right now. Please try again in a moment. If you're in crisis, please call **988** (Suicide & Crisis Lifeline) or **911** immediately.",
        timestamp: new Date().toISOString(),
        error: true
      };
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    if (value.length <= 2000) {
      setInput(value);
      setCharCount(value.length);
    }
  };

  const handleClearHistory = async () => {
    try {
      await axios.post(`${API_URL}/clear-history`, { userId: user?.id });
      const name = user?.name?.split(' ')[0] || '';
      setMessages([{
        id: Date.now(),
        role: 'assistant',
        content: `Our conversation has been cleared${name ? `, ${name}` : ''}. How can I support you today?`,
        timestamp: new Date().toISOString()
      }]);
      setShowCrisisAlert(false);
    } catch (error) {
      console.error('Error clearing history:', error);
    }
  };

  const handleLogout = async () => {
    if (isGuest) {
      exitGuestMode();
      navigate('/login');
    } else {
      await logout();
      navigate('/login');
    }
  };

  const handleSignUp = () => {
    navigate('/register');
  };

  return (
    <div className={`chat-container ${darkMode ? 'dark' : ''}`}>
      {/* Header */}
      <header className="chat-header" role="banner">
        <div className="header-content">
          <h1>💙 Mental Health Support</h1>
          <p>A safe space for emotional well-being</p>
        </div>

        <div className="header-actions">
          {/* Dark mode toggle */}
          <button
            className="icon-button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>

          {/* Tools menu */}
          <div className="tools-menu-wrapper" ref={toolsMenuRef}>
            <button
              className="icon-button"
              onClick={() => setShowToolsMenu(prev => !prev)}
              aria-label="Open tools menu"
              aria-expanded={showToolsMenu}
              title="Tools"
            >
              🛠️
            </button>
            {showToolsMenu && (
              <div className="tools-dropdown" role="menu">
                <button role="menuitem" onClick={() => { setShowMoodTracker(true); setShowToolsMenu(false); }}>
                  📊 Log Mood
                </button>
                <button role="menuitem" onClick={() => { setShowMoodChart(true); setShowToolsMenu(false); }}>
                  📈 Mood History
                </button>
                <button role="menuitem" onClick={() => { setShowBreathing(true); setShowToolsMenu(false); }}>
                  🌬️ Breathing Exercise
                </button>
                <button role="menuitem" onClick={() => { setShowGrounding(true); setShowToolsMenu(false); }}>
                  🌿 Grounding Exercise
                </button>
                <button role="menuitem" onClick={() => navigate('/assessment')}>
                  📋 Mental Health Screening
                </button>
                <hr />
                <button role="menuitem" onClick={handleClearHistory}>
                  🔄 New Conversation
                </button>
                {isAuthenticated && (
                  <button role="menuitem" onClick={handleLogout}>
                    🚪 Sign Out
                  </button>
                )}
                {isGuest && (
                  <>
                    <button role="menuitem" onClick={handleSignUp}>
                      ✨ Create Account
                    </button>
                    <button role="menuitem" onClick={handleLogout}>
                      🚪 Exit Guest Mode
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* User info */}
          {isAuthenticated && user && (
            <div className="user-badge" aria-label={`Signed in as ${user.name}`}>
              👤 {user.name?.split(' ')[0]}
            </div>
          )}
          {isGuest && (
            <button
              className="guest-header-btn"
              onClick={handleSignUp}
              title="Create a free account to save your progress"
            >
              Sign Up Free
            </button>
          )}
        </div>
      </header>

      {/* Crisis Alert */}
      {showCrisisAlert && (
        <CrisisAlert
          crisisInfo={crisisInfo}
          onClose={() => setShowCrisisAlert(false)}
        />
      )}

      {/* Mood Tracker Modal */}
      {showMoodTracker && (
        <MoodTracker
          onClose={() => setShowMoodTracker(false)}
          onSaved={() => {}}
        />
      )}

      {/* Breathing Exercise Modal */}
      {showBreathing && (
        <BreathingExercise onClose={() => setShowBreathing(false)} />
      )}

      {/* Grounding Exercise Modal */}
      {showGrounding && (
        <GroundingExercise onClose={() => setShowGrounding(false)} />
      )}

      {/* Mood Chart Modal */}
      {showMoodChart && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Mood History">
          <div className="modal-content">
            <div className="modal-header">
              <h2>📈 Your Mood History</h2>
              <button className="close-button" onClick={() => setShowMoodChart(false)} aria-label="Close mood chart">×</button>
            </div>
            <MoodChart />
          </div>
        </div>
      )}

      {/* Guest banner */}
      {isGuest && (
        <div className="guest-banner" role="note">
          <span>👤 You're chatting as a guest — your history won't be saved.</span>
          <button className="guest-banner-btn" onClick={handleSignUp}>
            Create Free Account →
          </button>
        </div>
      )}

      {/* Disclaimer */}
      <div className="disclaimer" role="note">
        ⚠️ This chatbot provides support but is not a substitute for professional care.
        In emergencies, call <strong>988</strong> or <strong>911</strong>.
      </div>

      {/* Quick action bar */}
      <div className="quick-actions" role="toolbar" aria-label="Quick actions">
        <button
          className="quick-action-btn"
          onClick={() => setShowMoodTracker(true)}
          aria-label="Log your mood"
        >
          📊 Log Mood
        </button>
        <button
          className="quick-action-btn"
          onClick={() => setShowBreathing(true)}
          aria-label="Start breathing exercise"
        >
          🌬️ Breathe
        </button>
        <button
          className="quick-action-btn"
          onClick={() => setShowGrounding(true)}
          aria-label="Start grounding exercise"
        >
          🌿 Ground
        </button>
        <button
          className="quick-action-btn"
          onClick={() => navigate('/assessment')}
          aria-label="Take mental health screening"
        >
          📋 Screen
        </button>
      </div>

      {/* Messages */}
      <main className="chat-messages" role="log" aria-live="polite" aria-label="Conversation">
        {messages.map((message) => (
          <Message key={message.id} message={message} />
        ))}
        {isTyping && <TypingIndicator />}
        <div ref={messagesEndRef} aria-hidden="true" />
      </main>

      {/* Input area */}
      <footer className="chat-input" role="contentinfo">
        <div className="input-wrapper">
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            placeholder="Share what's on your mind... (Shift+Enter for new line)"
            disabled={isTyping}
            rows={1}
            aria-label="Type your message"
            aria-multiline="true"
            maxLength={2000}
          />
          {charCount > 1800 && (
            <span className={`char-counter ${charCount > 1950 ? 'warning' : ''}`} aria-live="polite">
              {charCount}/2000
            </span>
          )}
        </div>
        <button
          onClick={handleSend}
          disabled={!input.trim() || isTyping}
          aria-label="Send message"
          aria-busy={isTyping}
        >
          {isTyping ? '...' : 'Send'}
        </button>
      </footer>
    </div>
  );
}

export default Chat;
