import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const CONCERNS = [
  { value: 'anxiety', label: '😰 Anxiety', desc: 'Worry, panic, nervousness' },
  { value: 'depression', label: '😔 Depression', desc: 'Sadness, low mood, hopelessness' },
  { value: 'stress', label: '😤 Stress', desc: 'Overwhelm, pressure, burnout' },
  { value: 'sleep', label: '😴 Sleep Issues', desc: 'Insomnia, fatigue, nightmares' },
  { value: 'relationships', label: '💔 Relationships', desc: 'Conflict, loneliness, boundaries' },
  { value: 'grief', label: '🕊️ Grief & Loss', desc: 'Bereavement, loss, mourning' },
  { value: 'trauma', label: '🌊 Trauma', desc: 'Past experiences, PTSD, healing' },
  { value: 'self_esteem', label: '🪞 Self-Esteem', desc: 'Confidence, self-worth, identity' },
  { value: 'anger', label: '🔥 Anger', desc: 'Frustration, irritability, rage' },
  { value: 'other', label: '💭 Other', desc: 'Something else on your mind' }
];

const SUPPORT_STYLES = [
  { value: 'listening', label: '👂 Just Listen', desc: 'I need to vent and feel heard' },
  { value: 'advice', label: '💡 Give Advice', desc: 'I want practical suggestions and strategies' },
  { value: 'both', label: '🤝 Both', desc: 'Listen first, then offer guidance' }
];

const GOALS = [
  { value: 'cope_better', label: 'Cope better with daily stress' },
  { value: 'understand_feelings', label: 'Understand my emotions better' },
  { value: 'find_therapist', label: 'Find a professional therapist' },
  { value: 'track_mood', label: 'Track my mood over time' },
  { value: 'crisis_support', label: 'Have support during difficult moments' },
  { value: 'learn_techniques', label: 'Learn coping techniques' }
];

function Onboarding() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState({
    primaryConcerns: [],
    supportStyle: 'both',
    previousTherapy: null,
    currentlyInTherapy: false,
    goals: []
  });
  const [loading, setLoading] = useState(false);
  const { completeOnboarding, user } = useAuth();
  const navigate = useNavigate();

  const toggleConcern = (value) => {
    setData(prev => ({
      ...prev,
      primaryConcerns: prev.primaryConcerns.includes(value)
        ? prev.primaryConcerns.filter(c => c !== value)
        : [...prev.primaryConcerns, value]
    }));
  };

  const toggleGoal = (value) => {
    setData(prev => ({
      ...prev,
      goals: prev.goals.includes(value)
        ? prev.goals.filter(g => g !== value)
        : [...prev.goals, value]
    }));
  };

  const handleFinish = async () => {
    setLoading(true);
    try {
      await completeOnboarding(data);
      navigate('/chat');
    } catch (error) {
      console.error('Onboarding error:', error);
      navigate('/chat'); // Navigate anyway
    } finally {
      setLoading(false);
    }
  };

  const totalSteps = 4;

  return (
    <div className="onboarding-page">
      <div className="onboarding-container">
        {/* Progress bar */}
        <div className="onboarding-progress" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={totalSteps}>
          <div className="progress-bar" style={{ width: `${(step / totalSteps) * 100}%` }} />
          <span className="progress-text">Step {step} of {totalSteps}</span>
        </div>

        {/* Step 1: Welcome */}
        {step === 1 && (
          <div className="onboarding-step">
            <div className="onboarding-icon">💙</div>
            <h1>Welcome, {user?.name?.split(' ')[0] || 'there'}!</h1>
            <p className="onboarding-subtitle">
              I'm here to support you. Let me ask a few quick questions so I can provide the most helpful experience for you.
            </p>
            <p className="onboarding-note">
              Your answers help personalize your experience. You can change these anytime in settings.
            </p>
            <div className="onboarding-reassurance">
              <span>🔒 Private</span>
              <span>🤝 Non-judgmental</span>
              <span>💙 Supportive</span>
            </div>
            <button className="onboarding-button" onClick={() => setStep(2)}>
              Let's Begin →
            </button>
          </div>
        )}

        {/* Step 2: Primary concerns */}
        {step === 2 && (
          <div className="onboarding-step">
            <h2>What brings you here today?</h2>
            <p className="onboarding-subtitle">Select all that apply. There are no wrong answers.</p>
            <div className="concern-grid">
              {CONCERNS.map(concern => (
                <button
                  key={concern.value}
                  className={`concern-card ${data.primaryConcerns.includes(concern.value) ? 'selected' : ''}`}
                  onClick={() => toggleConcern(concern.value)}
                  aria-pressed={data.primaryConcerns.includes(concern.value)}
                >
                  <span className="concern-label">{concern.label}</span>
                  <span className="concern-desc">{concern.desc}</span>
                </button>
              ))}
            </div>
            <div className="onboarding-nav">
              <button className="onboarding-button onboarding-button--secondary" onClick={() => setStep(1)}>← Back</button>
              <button className="onboarding-button" onClick={() => setStep(3)} disabled={data.primaryConcerns.length === 0}>
                Next →
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Support style */}
        {step === 3 && (
          <div className="onboarding-step">
            <h2>How can I best support you?</h2>
            <p className="onboarding-subtitle">This helps me tailor how I respond to you.</p>
            <div className="support-style-grid">
              {SUPPORT_STYLES.map(style => (
                <button
                  key={style.value}
                  className={`support-card ${data.supportStyle === style.value ? 'selected' : ''}`}
                  onClick={() => setData(prev => ({ ...prev, supportStyle: style.value }))}
                  aria-pressed={data.supportStyle === style.value}
                >
                  <span className="support-label">{style.label}</span>
                  <span className="support-desc">{style.desc}</span>
                </button>
              ))}
            </div>

            <div className="therapy-question">
              <p>Are you currently working with a therapist or counselor?</p>
              <div className="radio-group">
                <label>
                  <input type="radio" name="currentTherapy" checked={data.currentlyInTherapy === true}
                    onChange={() => setData(prev => ({ ...prev, currentlyInTherapy: true }))} />
                  Yes
                </label>
                <label>
                  <input type="radio" name="currentTherapy" checked={data.currentlyInTherapy === false}
                    onChange={() => setData(prev => ({ ...prev, currentlyInTherapy: false }))} />
                  No
                </label>
              </div>
            </div>

            <div className="onboarding-nav">
              <button className="onboarding-button onboarding-button--secondary" onClick={() => setStep(2)}>← Back</button>
              <button className="onboarding-button" onClick={() => setStep(4)}>Next →</button>
            </div>
          </div>
        )}

        {/* Step 4: Goals */}
        {step === 4 && (
          <div className="onboarding-step">
            <h2>What are your goals?</h2>
            <p className="onboarding-subtitle">Select what you'd like to achieve. You can always update these later.</p>
            <div className="goals-grid">
              {GOALS.map(goal => (
                <button
                  key={goal.value}
                  className={`goal-card ${data.goals.includes(goal.value) ? 'selected' : ''}`}
                  onClick={() => toggleGoal(goal.value)}
                  aria-pressed={data.goals.includes(goal.value)}
                >
                  {data.goals.includes(goal.value) ? '✅' : '○'} {goal.label}
                </button>
              ))}
            </div>

            <div className="onboarding-nav">
              <button className="onboarding-button onboarding-button--secondary" onClick={() => setStep(3)}>← Back</button>
              <button className="onboarding-button" onClick={handleFinish} disabled={loading} aria-busy={loading}>
                {loading ? 'Setting up...' : '🚀 Start My Journey'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Onboarding;
