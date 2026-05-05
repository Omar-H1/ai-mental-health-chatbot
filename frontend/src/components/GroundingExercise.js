import React, { useState } from 'react';

const STEPS = [
  {
    number: 5,
    sense: 'See',
    emoji: '👁️',
    instruction: 'Name 5 things you can SEE right now',
    placeholder: 'e.g., a lamp, my hands, a window...',
    color: '#6B46C1',
    tip: 'Look around slowly. Notice colors, shapes, textures.'
  },
  {
    number: 4,
    sense: 'Touch',
    emoji: '✋',
    instruction: 'Name 4 things you can TOUCH or FEEL',
    placeholder: 'e.g., the chair beneath me, my shirt...',
    color: '#2B6CB0',
    tip: 'Notice the temperature, texture, and weight of things around you.'
  },
  {
    number: 3,
    sense: 'Hear',
    emoji: '👂',
    instruction: 'Name 3 things you can HEAR right now',
    placeholder: 'e.g., traffic outside, my breathing...',
    color: '#276749',
    tip: 'Listen for both near and distant sounds.'
  },
  {
    number: 2,
    sense: 'Smell',
    emoji: '👃',
    instruction: 'Name 2 things you can SMELL',
    placeholder: 'e.g., coffee, fresh air, my lotion...',
    color: '#744210',
    tip: "If you can't smell anything, think of 2 of your favorite smells."
  },
  {
    number: 1,
    sense: 'Taste',
    emoji: '👅',
    instruction: 'Name 1 thing you can TASTE',
    placeholder: 'e.g., mint from toothpaste, coffee...',
    color: '#702459',
    tip: "If you can't taste anything, think of your favorite taste."
  }
];

function GroundingExercise({ onClose }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState(Array(5).fill(''));
  const [isComplete, setIsComplete] = useState(false);
  const [started, setStarted] = useState(false);

  const step = STEPS[currentStep];

  const handleAnswerChange = (value) => {
    const newAnswers = [...answers];
    newAnswers[currentStep] = value;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      setIsComplete(true);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep(prev => prev - 1);
  };

  const handleRestart = () => {
    setCurrentStep(0);
    setAnswers(Array(5).fill(''));
    setIsComplete(false);
    setStarted(false);
  };

  const canProceed = answers[currentStep].trim().length > 0;

  return (
    <div className="exercise-overlay" role="dialog" aria-modal="true" aria-label="5-4-3-2-1 Grounding Exercise">
      <div className="exercise-modal exercise-modal--grounding">
        <div className="exercise-header">
          <h2>🌿 5-4-3-2-1 Grounding</h2>
          <button className="close-button" onClick={onClose} aria-label="Close grounding exercise">×</button>
        </div>

        {!started && !isComplete && (
          <div className="grounding-intro">
            <div className="grounding-intro-icon">🌿</div>
            <h3>Grounding Technique</h3>
            <p>
              This exercise helps bring you back to the present moment by engaging your five senses.
              It's especially helpful during anxiety, panic, or overwhelming emotions.
            </p>
            <div className="grounding-steps-preview">
              {STEPS.map(s => (
                <div key={s.number} className="preview-step" style={{ borderLeftColor: s.color }}>
                  <span className="preview-number" style={{ color: s.color }}>{s.number}</span>
                  <span>{s.emoji} {s.sense}</span>
                </div>
              ))}
            </div>
            <p className="grounding-tip">
              Take a slow breath before you begin. There are no right or wrong answers.
            </p>
            <button className="exercise-start-btn" onClick={() => setStarted(true)}>
              Begin Exercise
            </button>
          </div>
        )}

        {started && !isComplete && (
          <div className="grounding-step">
            {/* Progress dots */}
            <div className="grounding-progress" aria-label={`Step ${currentStep + 1} of ${STEPS.length}`}>
              {STEPS.map((s, i) => (
                <div
                  key={i}
                  className={`grounding-dot ${i < currentStep ? 'done' : i === currentStep ? 'current' : ''}`}
                  style={{ backgroundColor: i <= currentStep ? s.color : '#e2e8f0' }}
                  aria-hidden="true"
                />
              ))}
            </div>

            {/* Step header */}
            <div className="grounding-step-header" style={{ borderColor: step.color }}>
              <div className="grounding-number" style={{ backgroundColor: step.color }}>
                {step.number}
              </div>
              <div className="grounding-sense">
                <span className="sense-emoji">{step.emoji}</span>
                <span className="sense-name">{step.sense}</span>
              </div>
            </div>

            <h3 className="grounding-instruction">{step.instruction}</h3>
            <p className="grounding-tip-text">💡 {step.tip}</p>

            <textarea
              className="grounding-input"
              value={answers[currentStep]}
              onChange={(e) => handleAnswerChange(e.target.value)}
              placeholder={step.placeholder}
              rows={3}
              aria-label={step.instruction}
              autoFocus
            />

            <div className="exercise-controls">
              {currentStep > 0 && (
                <button className="exercise-stop-btn" onClick={handleBack}>← Back</button>
              )}
              <button
                className="exercise-start-btn"
                onClick={handleNext}
                disabled={!canProceed}
                style={{ backgroundColor: canProceed ? step.color : '#a0aec0' }}
              >
                {currentStep < STEPS.length - 1 ? 'Next →' : 'Finish ✓'}
              </button>
            </div>
          </div>
        )}

        {isComplete && (
          <div className="grounding-complete">
            <div className="complete-icon">🌟</div>
            <h3>Well done!</h3>
            <p>You've completed the 5-4-3-2-1 grounding exercise. Take a moment to notice how you feel now compared to when you started.</p>

            <div className="grounding-summary">
              <h4>Your responses:</h4>
              {STEPS.map((s, i) => (
                <div key={i} className="summary-item" style={{ borderLeftColor: s.color }}>
                  <strong style={{ color: s.color }}>{s.number} {s.emoji} {s.sense}:</strong>
                  <p>{answers[i]}</p>
                </div>
              ))}
            </div>

            <div className="complete-message">
              <p>
                🌿 Grounding exercises work by redirecting your attention to the present moment,
                interrupting the cycle of anxious thoughts. Practice this whenever you feel overwhelmed.
              </p>
            </div>

            <div className="exercise-controls">
              <button className="exercise-stop-btn" onClick={handleRestart}>🔄 Do it again</button>
              <button className="exercise-start-btn" onClick={onClose}>✓ Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GroundingExercise;
