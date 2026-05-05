import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const ANSWER_OPTIONS = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Several days' },
  { value: 2, label: 'More than half the days' },
  { value: 3, label: 'Nearly every day' }
];

const SEVERITY_COLORS = {
  minimal: '#48BB78',
  mild: '#ECC94B',
  moderate: '#ED8936',
  moderately_severe: '#E53E3E',
  severe: '#9B2C2C'
};

const SEVERITY_ICONS = {
  minimal: '🟢',
  mild: '🟡',
  moderate: '🟠',
  moderately_severe: '🔴',
  severe: '🚨'
};

function Assessment() {
  const [searchParams] = useSearchParams();
  const [assessmentType, setAssessmentType] = useState(searchParams.get('type') || null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (assessmentType) {
      fetchQuestions(assessmentType);
    } else {
      fetchHistory();
    }
  }, [assessmentType]);

  const fetchQuestions = async (type) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/assessment/questions/${type}`);
      setQuestions(res.data.questions);
      setAnswers({});
      setCurrentQuestion(0);
      setResult(null);
    } catch (err) {
      setError('Failed to load assessment questions.');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/assessment/history`);
      setHistory(res.data.history);
    } catch (err) {
      // Ignore history fetch errors
    }
  };

  const handleAnswer = (questionIndex, value) => {
    setAnswers(prev => ({ ...prev, [questionIndex]: value }));
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentQuestion > 0) setCurrentQuestion(prev => prev - 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      const responses = questions.map((q, i) => ({
        questionIndex: i,
        answer: answers[i] || 0
      }));

      const res = await axios.post(`${API_URL}/api/assessment/submit`, {
        type: assessmentType,
        responses
      });

      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit assessment.');
    } finally {
      setLoading(false);
    }
  };

  const allAnswered = questions.length > 0 && questions.every((_, i) => answers[i] !== undefined);
  const progress = questions.length > 0 ? ((currentQuestion + 1) / questions.length) * 100 : 0;

  // Assessment type selector
  if (!assessmentType) {
    return (
      <div className="assessment-page">
        <div className="assessment-container">
          <button className="back-link" onClick={() => navigate('/chat')}>← Back to Chat</button>
          <h1>📋 Mental Health Screenings</h1>
          <p className="assessment-intro">
            These are clinically validated screening tools used by healthcare professionals worldwide.
            They help identify symptoms and guide conversations with mental health providers.
          </p>
          <div className="assessment-disclaimer">
            ⚠️ These screenings are <strong>not diagnostic tools</strong>. Results should be discussed with a qualified healthcare provider.
          </div>

          <div className="assessment-type-grid">
            <div className="assessment-type-card" onClick={() => setAssessmentType('PHQ-9')}>
              <div className="assessment-type-icon">😔</div>
              <h3>PHQ-9</h3>
              <p className="assessment-type-name">Depression Screening</p>
              <p className="assessment-type-desc">
                The Patient Health Questionnaire-9 is the gold standard for depression screening.
                9 questions · ~2 minutes
              </p>
              <button className="assessment-start-btn">Start PHQ-9 →</button>
            </div>

            <div className="assessment-type-card" onClick={() => setAssessmentType('GAD-7')}>
              <div className="assessment-type-icon">😰</div>
              <h3>GAD-7</h3>
              <p className="assessment-type-name">Anxiety Screening</p>
              <p className="assessment-type-desc">
                The Generalized Anxiety Disorder scale is widely used to screen for anxiety disorders.
                7 questions · ~2 minutes
              </p>
              <button className="assessment-start-btn">Start GAD-7 →</button>
            </div>
          </div>

          {history.length > 0 && (
            <div className="assessment-history">
              <h3>Previous Assessments</h3>
              <div className="history-list">
                {history.slice(0, 5).map((item, i) => (
                  <div key={i} className="history-item">
                    <span className="history-type">{item.type}</span>
                    <span className="history-score">Score: {item.totalScore}</span>
                    <span className="history-severity" style={{ color: SEVERITY_COLORS[item.severity] }}>
                      {SEVERITY_ICONS[item.severity]} {item.severity.replace('_', ' ')}
                    </span>
                    <span className="history-date">
                      {new Date(item.completedAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Results view
  if (result) {
    const { result: r, urgentWarning } = result;
    return (
      <div className="assessment-page">
        <div className="assessment-container">
          <div className="assessment-result">
            <h2>📋 {r.type} Results</h2>

            {urgentWarning && (
              <div className="urgent-warning" role="alert">
                <h3>🚨 Important</h3>
                <p>{urgentWarning.message}</p>
                <div className="crisis-contacts-mini">
                  <a href="tel:988">📞 Call/Text 988</a>
                  <a href="sms:741741">💬 Text HOME to 741741</a>
                </div>
              </div>
            )}

            <div className="result-score-card" style={{ borderColor: SEVERITY_COLORS[r.severity] }}>
              <div className="result-score">{r.totalScore}<span>/{r.maxScore}</span></div>
              <div className="result-severity" style={{ color: SEVERITY_COLORS[r.severity] }}>
                {SEVERITY_ICONS[r.severity]} {r.severity.replace('_', ' ').toUpperCase()}
              </div>
              <div className="result-interpretation">{r.interpretation}</div>
            </div>

            <div className="result-recommendation">
              <h3>💡 Recommendation</h3>
              <p>{r.recommendation}</p>
            </div>

            {r.professionalHelpSuggested && (
              <div className="professional-help-box">
                <h3>🔍 Find Professional Help</h3>
                <div className="help-links">
                  <a href="https://www.psychologytoday.com/us/therapists" target="_blank" rel="noopener noreferrer">
                    Psychology Today Therapist Finder
                  </a>
                  <a href="https://www.betterhelp.com" target="_blank" rel="noopener noreferrer">
                    BetterHelp (Online Therapy)
                  </a>
                  <a href="https://www.talkspace.com" target="_blank" rel="noopener noreferrer">
                    Talkspace (Online Therapy)
                  </a>
                </div>
                <p className="help-note">SAMHSA Helpline: <strong>1-800-662-4357</strong> (free, confidential, 24/7)</p>
              </div>
            )}

            <div className="result-disclaimer">
              ⚠️ This screening is not a diagnosis. Please share these results with a healthcare provider for proper evaluation and support.
            </div>

            <div className="result-actions">
              <button className="assessment-start-btn" onClick={() => { setAssessmentType(null); setResult(null); }}>
                Take Another Assessment
              </button>
              <button className="assessment-back-btn" onClick={() => navigate('/chat')}>
                Return to Chat
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Question view
  if (loading && questions.length === 0) {
    return <div className="assessment-page"><div className="assessment-container"><p>Loading...</p></div></div>;
  }

  const question = questions[currentQuestion];

  return (
    <div className="assessment-page">
      <div className="assessment-container">
        <button className="back-link" onClick={() => setAssessmentType(null)}>← Back</button>
        <h2>{assessmentType === 'PHQ-9' ? '😔 Depression Screening (PHQ-9)' : '😰 Anxiety Screening (GAD-7)'}</h2>
        <p className="assessment-period">Over the last 2 weeks, how often have you been bothered by:</p>

        {/* Progress bar */}
        <div className="assessment-progress">
          <div className="assessment-progress-bar" style={{ width: `${progress}%` }} />
          <span>{currentQuestion + 1} / {questions.length}</span>
        </div>

        {error && <div className="auth-error" role="alert">⚠️ {error}</div>}

        {question && (
          <div className="question-card">
            <p className="question-text">{question.question}</p>
            <div className="answer-options" role="radiogroup" aria-label={question.question}>
              {ANSWER_OPTIONS.map(option => (
                <label
                  key={option.value}
                  className={`answer-option ${answers[currentQuestion] === option.value ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name={`question-${currentQuestion}`}
                    value={option.value}
                    checked={answers[currentQuestion] === option.value}
                    onChange={() => handleAnswer(currentQuestion, option.value)}
                  />
                  <span className="answer-value">{option.value}</span>
                  <span className="answer-label">{option.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="assessment-nav">
          {currentQuestion > 0 && (
            <button className="assessment-back-btn" onClick={handleBack}>← Previous</button>
          )}
          {currentQuestion < questions.length - 1 ? (
            <button
              className="assessment-next-btn"
              onClick={handleNext}
              disabled={answers[currentQuestion] === undefined}
            >
              Next →
            </button>
          ) : (
            <button
              className="assessment-submit-btn"
              onClick={handleSubmit}
              disabled={!allAnswered || loading}
              aria-busy={loading}
            >
              {loading ? 'Submitting...' : 'See Results →'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default Assessment;
