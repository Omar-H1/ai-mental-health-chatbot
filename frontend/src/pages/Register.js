import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';


const CONCERNS = [
  { value: 'anxiety', label: '😰 Anxiety' },
  { value: 'depression', label: '😔 Depression' },
  { value: 'stress', label: '😤 Stress' },
  { value: 'sleep', label: '😴 Sleep Issues' },
  { value: 'relationships', label: '💔 Relationships' },
  { value: 'grief', label: '🕊️ Grief & Loss' },
  { value: 'trauma', label: '🌊 Trauma' },
  { value: 'self_esteem', label: '🪞 Self-Esteem' },
  { value: 'other', label: '💭 Other' }
];

function Register() {
  const [step, setStep] = useState(1); // 1: account, 2: consent
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    dateOfBirth: '',
    consentGiven: false,
    termsAccepted: false
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { register, continueAsGuest } = useAuth();
  const navigate = useNavigate();

  const handleGuestAccess = () => {
    continueAsGuest();
    navigate('/chat');
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim() || formData.name.length < 2) newErrors.name = 'Name must be at least 2 characters';
    if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Valid email required';
    if (!formData.password || formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) newErrors.password = 'Password must contain uppercase, lowercase, and a number';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleNext = (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.consentGiven || !formData.termsAccepted) {
      setErrors({ consent: 'You must accept both the privacy policy and terms of service to continue.' });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        dateOfBirth: formData.dateOfBirth || undefined,
        consentGiven: 'true',
        termsAccepted: 'true'
      });
      navigate('/onboarding');
    } catch (err) {
      setErrors({ submit: err.response?.data?.error || 'Registration failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container auth-container--wide">
        <div className="auth-header">
          <h1>💙 Mental Health Support</h1>
          <p>Create a safe space for your well-being journey.</p>
        </div>

        {/* Step indicator */}
        <div className="step-indicator" aria-label="Registration progress">
          <div className={`step ${step >= 1 ? 'active' : ''}`}>1. Account</div>
          <div className="step-divider" />
          <div className={`step ${step >= 2 ? 'active' : ''}`}>2. Consent</div>
        </div>

        {step === 1 && (
          <form className="auth-form" onSubmit={handleNext} noValidate>
            <h2>Create Your Account</h2>

            {errors.submit && <div className="auth-error" role="alert">⚠️ {errors.submit}</div>}

            <div className="form-group">
              <label htmlFor="name">Your Name</label>
              <input id="name" name="name" type="text" value={formData.name}
                onChange={handleChange} placeholder="How should we call you?" required aria-required="true" />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input id="email" name="email" type="email" value={formData.email}
                onChange={handleChange} placeholder="your@email.com" required aria-required="true" autoComplete="email" />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type="password" value={formData.password}
                onChange={handleChange} placeholder="At least 8 characters" required aria-required="true" autoComplete="new-password" />
              {errors.password && <span className="field-error">{errors.password}</span>}
              <small className="field-hint">Must contain uppercase, lowercase, and a number</small>
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input id="confirmPassword" name="confirmPassword" type="password" value={formData.confirmPassword}
                onChange={handleChange} placeholder="Repeat your password" required aria-required="true" autoComplete="new-password" />
              {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="dateOfBirth">Date of Birth <span className="optional">(optional, for age verification)</span></label>
              <input id="dateOfBirth" name="dateOfBirth" type="date" value={formData.dateOfBirth}
                onChange={handleChange} max={new Date().toISOString().split('T')[0]} />
            </div>

            <button type="submit" className="auth-button">Continue →</button>

            <div className="auth-links">
              <p>Already have an account? <Link to="/login">Sign in</Link></p>
            </div>

            {/* Divider */}
            <div className="auth-divider">
              <span>or</span>
            </div>

            {/* Guest access */}
            <div className="guest-section">
              <button
                className="guest-button"
                onClick={handleGuestAccess}
                type="button"
              >
                👤 Continue as Guest
              </button>
              <p className="guest-note">
                No account needed — chat freely. You can always create an account later.
              </p>
            </div>
          </form>
        )}

        {step === 2 && (
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <h2>Privacy & Consent</h2>
            <p className="consent-intro">
              Before we begin, please read and acknowledge the following. Your trust matters to us.
            </p>

            {errors.consent && <div className="auth-error" role="alert">⚠️ {errors.consent}</div>}
            {errors.submit && <div className="auth-error" role="alert">⚠️ {errors.submit}</div>}

            <div className="consent-box">
              <h3>🤖 About This App</h3>
              <ul>
                <li>This is an <strong>AI-powered support tool</strong>, not a licensed therapist or medical service.</li>
                <li>It <strong>cannot diagnose</strong> mental health conditions or prescribe treatment.</li>
                <li>It is <strong>not a substitute</strong> for professional mental health care.</li>
                <li>In a crisis, please call <strong>988</strong> (US) or <strong>911</strong> immediately.</li>
              </ul>
            </div>

            <div className="consent-box">
              <h3>🔒 Your Privacy</h3>
              <ul>
                <li>Conversation content is <strong>not stored</strong> in our database.</li>
                <li>Only anonymized emotional patterns and mood entries are stored.</li>
                <li>You can export or delete all your data at any time.</li>
                <li>We never sell or share your data with third parties.</li>
              </ul>
            </div>

            <div className="consent-checkbox">
              <label>
                <input type="checkbox" name="consentGiven" checked={formData.consentGiven} onChange={handleChange} aria-required="true" />
                <span>
                  I understand this is an AI support tool, not professional therapy. I consent to the{' '}
                  <Link to="/privacy" target="_blank">Privacy Policy</Link> and data practices described above.
                </span>
              </label>
            </div>

            <div className="consent-checkbox">
              <label>
                <input type="checkbox" name="termsAccepted" checked={formData.termsAccepted} onChange={handleChange} aria-required="true" />
                <span>
                  I accept the{' '}
                  <Link to="/terms" target="_blank">Terms of Service</Link> and I am at least 13 years old.
                </span>
              </label>
            </div>

            <div className="auth-button-group">
              <button type="button" className="auth-button auth-button--secondary" onClick={() => setStep(1)}>
                ← Back
              </button>
              <button type="submit" className="auth-button" disabled={loading || !formData.consentGiven || !formData.termsAccepted} aria-busy={loading}>
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default Register;
