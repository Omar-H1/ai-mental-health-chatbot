import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const MOODS = [
  { score: 1, label: 'terrible', emoji: '😭', color: '#E53E3E' },
  { score: 2, label: 'very_bad', emoji: '😢', color: '#FC8181' },
  { score: 3, label: 'bad', emoji: '😞', color: '#F6AD55' },
  { score: 4, label: 'poor', emoji: '😕', color: '#FAF089' },
  { score: 5, label: 'okay', emoji: '😐', color: '#F6E05E' },
  { score: 6, label: 'fine', emoji: '🙂', color: '#9AE6B4' },
  { score: 7, label: 'good', emoji: '😊', color: '#68D391' },
  { score: 8, label: 'great', emoji: '😄', color: '#48BB78' },
  { score: 9, label: 'excellent', emoji: '😁', color: '#38A169' },
  { score: 10, label: 'amazing', emoji: '🤩', color: '#276749' }
];

const EMOTIONS = [
  { value: 'anxious', label: '😰 Anxious' },
  { value: 'depressed', label: '😔 Depressed' },
  { value: 'stressed', label: '😤 Stressed' },
  { value: 'angry', label: '😠 Angry' },
  { value: 'neutral', label: '😐 Neutral' },
  { value: 'calm', label: '😌 Calm' },
  { value: 'happy', label: '😊 Happy' },
  { value: 'hopeful', label: '🌟 Hopeful' },
  { value: 'grateful', label: '🙏 Grateful' }
];

const TAGS = [
  { value: 'work', label: '💼 Work' },
  { value: 'relationships', label: '💕 Relationships' },
  { value: 'health', label: '🏥 Health' },
  { value: 'sleep', label: '😴 Sleep' },
  { value: 'exercise', label: '🏃 Exercise' },
  { value: 'social', label: '👥 Social' },
  { value: 'family', label: '👨‍👩‍👧 Family' },
  { value: 'finances', label: '💰 Finances' }
];

function MoodTracker({ onClose, onSaved }) {
  const [selectedMood, setSelectedMood] = useState(null);
  const [selectedEmotion, setSelectedEmotion] = useState('neutral');
  const [selectedTags, setSelectedTags] = useState([]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const { isGuest } = useAuth();
  const navigate = useNavigate();

  const toggleTag = (value) => {
    setSelectedTags(prev =>
      prev.includes(value) ? prev.filter(t => t !== value) : [...prev, value]
    );
  };

  const handleSave = async () => {
    if (!selectedMood) return;
    setSaving(true);
    setError('');

    try {
      await axios.post(`${API_URL}/api/mood`, {
        score: selectedMood.score,
        label: selectedMood.label,
        emotion: selectedEmotion,
        note: note.trim(),
        tags: selectedTags
      });

      setSaved(true);
      if (onSaved) onSaved(selectedMood);

      setTimeout(() => {
        if (onClose) onClose();
      }, 1500);

    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save mood. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <div className="mood-tracker-overlay" role="dialog" aria-modal="true">
        <div className="mood-tracker-modal">
          <div className="mood-saved">
            <div className="mood-saved-icon">{selectedMood?.emoji}</div>
            <h3>Mood logged! ✓</h3>
            <p>Your check-in has been saved.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mood-tracker-overlay" role="dialog" aria-modal="true" aria-label="Daily Mood Check-in">
      <div className="mood-tracker-modal">
        <div className="mood-tracker-header">
          <h2>📊 How are you feeling?</h2>
          {onClose && (
            <button className="close-button" onClick={onClose} aria-label="Close mood tracker">×</button>
          )}
        </div>

        <p className="mood-tracker-subtitle">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>

        {error && <div className="auth-error" role="alert">⚠️ {error}</div>}

        {/* Mood selector */}
        <div className="mood-selector" role="group" aria-label="Select your mood">
          {MOODS.map(mood => (
            <button
              key={mood.score}
              className={`mood-button ${selectedMood?.score === mood.score ? 'selected' : ''}`}
              onClick={() => setSelectedMood(mood)}
              style={{
                borderColor: selectedMood?.score === mood.score ? mood.color : 'transparent',
                backgroundColor: selectedMood?.score === mood.score ? `${mood.color}20` : 'transparent'
              }}
              aria-pressed={selectedMood?.score === mood.score}
              aria-label={`${mood.emoji} ${mood.label} (${mood.score}/10)`}
              title={`${mood.label} (${mood.score}/10)`}
            >
              <span className="mood-emoji">{mood.emoji}</span>
              <span className="mood-score">{mood.score}</span>
            </button>
          ))}
        </div>

        {selectedMood && (
          <>
            <div className="mood-selected-label" style={{ color: selectedMood.color }}>
              {selectedMood.emoji} Feeling <strong>{selectedMood.label}</strong> ({selectedMood.score}/10)
            </div>

            {/* Emotion selector */}
            <div className="mood-section">
              <label className="mood-section-label">Primary emotion:</label>
              <div className="emotion-grid">
                {EMOTIONS.map(emotion => (
                  <button
                    key={emotion.value}
                    className={`emotion-button ${selectedEmotion === emotion.value ? 'selected' : ''}`}
                    onClick={() => setSelectedEmotion(emotion.value)}
                    aria-pressed={selectedEmotion === emotion.value}
                  >
                    {emotion.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tags */}
            <div className="mood-section">
              <label className="mood-section-label">What's affecting your mood? (optional)</label>
              <div className="tags-grid">
                {TAGS.map(tag => (
                  <button
                    key={tag.value}
                    className={`tag-button ${selectedTags.includes(tag.value) ? 'selected' : ''}`}
                    onClick={() => toggleTag(tag.value)}
                    aria-pressed={selectedTags.includes(tag.value)}
                  >
                    {tag.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Note */}
            <div className="mood-section">
              <label className="mood-section-label" htmlFor="mood-note">
                Add a note (optional):
              </label>
              <textarea
                id="mood-note"
                className="mood-note-input"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What's on your mind today?"
                rows={2}
                maxLength={500}
              />
              <small className="char-count">{note.length}/500</small>
            </div>

            {isGuest ? (
              <div className="guest-save-prompt">
                <p>📊 <strong>Sign up free</strong> to save your mood history and track your progress over time.</p>
                <div className="guest-save-actions">
                  <button
                    className="mood-save-button"
                    onClick={() => { if (onClose) onClose(); navigate('/register'); }}
                  >
                    ✨ Create Free Account
                  </button>
                  <button
                    className="mood-save-button mood-save-button--secondary"
                    onClick={onClose}
                  >
                    Continue as Guest
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="mood-save-button"
                onClick={handleSave}
                disabled={saving}
                aria-busy={saving}
              >
                {saving ? 'Saving...' : '✓ Save Check-in'}
              </button>
            )}
          </>
        )}

        {!selectedMood && (
          <p className="mood-prompt">👆 Tap an emoji to log your mood</p>
        )}
      </div>
    </div>
  );
}

export default MoodTracker;
