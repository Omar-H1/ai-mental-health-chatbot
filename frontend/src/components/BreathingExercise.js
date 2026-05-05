import React, { useState, useEffect, useRef } from 'react';

const EXERCISES = {
  box: {
    name: 'Box Breathing',
    description: 'Used by Navy SEALs to reduce stress and improve focus',
    phases: [
      { label: 'Inhale', duration: 4, color: '#6B46C1' },
      { label: 'Hold', duration: 4, color: '#9F7AEA' },
      { label: 'Exhale', duration: 4, color: '#48BB78' },
      { label: 'Hold', duration: 4, color: '#68D391' }
    ]
  },
  '478': {
    name: '4-7-8 Breathing',
    description: 'Activates the parasympathetic nervous system to calm anxiety',
    phases: [
      { label: 'Inhale', duration: 4, color: '#6B46C1' },
      { label: 'Hold', duration: 7, color: '#9F7AEA' },
      { label: 'Exhale', duration: 8, color: '#48BB78' }
    ]
  },
  calm: {
    name: 'Calm Breathing',
    description: 'Simple deep breathing to reduce stress',
    phases: [
      { label: 'Inhale', duration: 5, color: '#6B46C1' },
      { label: 'Exhale', duration: 5, color: '#48BB78' }
    ]
  }
};

function BreathingExercise({ onClose }) {
  const [selectedExercise, setSelectedExercise] = useState('box');
  const [isRunning, setIsRunning] = useState(false);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [cycleCount, setCycleCount] = useState(0);
  const [totalCycles] = useState(4);
  const intervalRef = useRef(null);
  const exercise = EXERCISES[selectedExercise];
  const currentPhase = exercise.phases[currentPhaseIndex];

  // Calculate circle animation progress
  const totalPhaseDuration = currentPhase ? currentPhase.duration : 4;
  const progress = currentPhase ? ((totalPhaseDuration - timeLeft) / totalPhaseDuration) * 100 : 0;

  useEffect(() => {
    if (isRunning) {
      const phase = exercise.phases[currentPhaseIndex];
      setTimeLeft(phase.duration);
    }
  }, [currentPhaseIndex, isRunning, selectedExercise]);

  useEffect(() => {
    if (!isRunning) return;

    intervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Move to next phase
          const nextPhaseIndex = (currentPhaseIndex + 1) % exercise.phases.length;
          if (nextPhaseIndex === 0) {
            const newCycleCount = cycleCount + 1;
            setCycleCount(newCycleCount);
            if (newCycleCount >= totalCycles) {
              setIsRunning(false);
              return 0;
            }
          }
          setCurrentPhaseIndex(nextPhaseIndex);
          return exercise.phases[nextPhaseIndex].duration;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalRef.current);
  }, [isRunning, currentPhaseIndex, cycleCount, exercise, totalCycles]);

  const handleStart = () => {
    setCurrentPhaseIndex(0);
    setCycleCount(0);
    setTimeLeft(exercise.phases[0].duration);
    setIsRunning(true);
  };

  const handleStop = () => {
    setIsRunning(false);
    clearInterval(intervalRef.current);
    setCurrentPhaseIndex(0);
    setCycleCount(0);
    setTimeLeft(0);
  };

  const handleExerciseChange = (key) => {
    handleStop();
    setSelectedExercise(key);
  };

  const isComplete = cycleCount >= totalCycles && !isRunning && cycleCount > 0;

  // Circle SVG animation
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="exercise-overlay" role="dialog" aria-modal="true" aria-label="Breathing Exercise">
      <div className="exercise-modal">
        <div className="exercise-header">
          <h2>🌬️ Breathing Exercise</h2>
          <button className="close-button" onClick={onClose} aria-label="Close breathing exercise">×</button>
        </div>

        {/* Exercise selector */}
        {!isRunning && !isComplete && (
          <div className="exercise-selector">
            {Object.entries(EXERCISES).map(([key, ex]) => (
              <button
                key={key}
                className={`exercise-option ${selectedExercise === key ? 'selected' : ''}`}
                onClick={() => handleExerciseChange(key)}
                aria-pressed={selectedExercise === key}
              >
                <strong>{ex.name}</strong>
                <small>{ex.description}</small>
              </button>
            ))}
          </div>
        )}

        {/* Breathing circle */}
        <div className="breathing-circle-container">
          <svg width="200" height="200" viewBox="0 0 200 200" aria-hidden="true">
            {/* Background circle */}
            <circle cx="100" cy="100" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="8" />
            {/* Progress circle */}
            {isRunning && (
              <circle
                cx="100" cy="100" r={radius}
                fill="none"
                stroke={currentPhase?.color || '#6B46C1'}
                strokeWidth="8"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform="rotate(-90 100 100)"
                style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s ease' }}
              />
            )}
            {/* Center content */}
            <text x="100" y="90" textAnchor="middle" fontSize="18" fontWeight="bold"
              fill={isRunning ? (currentPhase?.color || '#6B46C1') : '#718096'}>
              {isRunning ? currentPhase?.label : (isComplete ? '✓' : '●')}
            </text>
            <text x="100" y="115" textAnchor="middle" fontSize="28" fontWeight="bold" fill="#2D3748">
              {isRunning ? timeLeft : (isComplete ? 'Done!' : '')}
            </text>
          </svg>
        </div>

        {/* Phase indicators */}
        {isRunning && (
          <div className="phase-indicators" aria-live="polite" aria-atomic="true">
            {exercise.phases.map((phase, i) => (
              <div key={i} className={`phase-dot ${i === currentPhaseIndex ? 'active' : ''}`}
                style={{ backgroundColor: i === currentPhaseIndex ? phase.color : '#e2e8f0' }}
                title={phase.label} />
            ))}
          </div>
        )}

        {/* Cycle counter */}
        {(isRunning || isComplete) && (
          <div className="cycle-counter" aria-live="polite">
            Cycle {Math.min(cycleCount + (isRunning ? 1 : 0), totalCycles)} of {totalCycles}
          </div>
        )}

        {/* Completion message */}
        {isComplete && (
          <div className="exercise-complete">
            <p>🌟 Well done! You completed {totalCycles} cycles of {exercise.name}.</p>
            <p>Take a moment to notice how you feel.</p>
          </div>
        )}

        {/* Controls */}
        <div className="exercise-controls">
          {!isRunning && !isComplete && (
            <button className="exercise-start-btn" onClick={handleStart}>
              ▶ Start {exercise.name}
            </button>
          )}
          {isRunning && (
            <button className="exercise-stop-btn" onClick={handleStop}>
              ⏹ Stop
            </button>
          )}
          {isComplete && (
            <button className="exercise-start-btn" onClick={handleStart}>
              🔄 Do it again
            </button>
          )}
        </div>

        {/* Instructions */}
        {!isRunning && !isComplete && (
          <div className="exercise-instructions">
            <p><strong>How it works:</strong></p>
            <div className="phase-list">
              {exercise.phases.map((phase, i) => (
                <div key={i} className="phase-item" style={{ borderLeftColor: phase.color }}>
                  <strong>{phase.label}</strong> for {phase.duration} seconds
                </div>
              ))}
            </div>
            <p className="exercise-tip">Find a comfortable position. Breathe through your nose if possible.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default BreathingExercise;
