import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, continueAsGuest } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);
      if (!user.onboardingCompleted) {
        navigate('/onboarding');
      } else {
        navigate('/chat');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestAccess = () => {
    continueAsGuest();
    navigate('/chat');
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        {/* App branding */}
        <div className="auth-header">
          <div className="auth-logo" aria-hidden="true">💙</div>
          <h1>Mental Health Support</h1>
          <p>A safe, supportive space for your well-being</p>
        </div>

        {/* Sign in form */}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <h2>Sign In</h2>

          {error && (
            <div className="auth-error" role="alert">
              ⚠️ {error}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              autoComplete="email"
              aria-required="true"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              required
              autoComplete="current-password"
              aria-required="true"
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading || !email || !password}
            aria-busy={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <div className="auth-links">
            <p>
              Don't have an account?{' '}
              <Link to="/register">Create one — it's free</Link>
            </p>
          </div>
        </form>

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
            No account needed — chat freely. Sign up anytime to save your mood history and progress.
          </p>
        </div>

        <div className="auth-disclaimer">
          <p>🔒 Your privacy is protected. We never share your information.</p>
          <p>
            ⚠️ This app provides support but is not a substitute for professional care.
            In emergencies, call <strong>988</strong> or <strong>911</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
