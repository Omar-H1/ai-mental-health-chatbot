import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

import Chat from './Chat';
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import Assessment from './pages/Assessment';

const LoadingScreen = () => (
  <div className="loading-screen" role="status" aria-label="Loading">
    <div className="loading-spinner" aria-hidden="true" />
    <p>Loading...</p>
  </div>
);

// Allows authenticated users AND guests — only blocks if completely unauthenticated and not a guest
function GuestAllowedRoute({ children }) {
  const { isAuthenticated, isGuest, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  // Allow through if logged in OR chose guest mode
  if (isAuthenticated || isGuest) return children;

  // Otherwise send to login/welcome page
  return <Navigate to="/login" replace />;
}

// Requires full authentication (no guests)
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// Redirect authenticated users away from auth pages
// Guests can still see auth pages (so they can sign up)
function PublicRoute({ children }) {
  const { isAuthenticated, isGuest, loading, user } = useAuth();

  if (loading) return <LoadingScreen />;

  // If fully authenticated, redirect to chat
  if (isAuthenticated) {
    if (user && !user.onboardingCompleted) {
      return <Navigate to="/onboarding" replace />;
    }
    return <Navigate to="/chat" replace />;
  }

  // Guests can visit login/register to upgrade their account
  return children;
}

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes — login & register */}
            <Route path="/login" element={
              <PublicRoute><Login /></PublicRoute>
            } />
            <Route path="/register" element={
              <PublicRoute><Register /></PublicRoute>
            } />

            {/* Onboarding — requires full auth */}
            <Route path="/onboarding" element={
              <ProtectedRoute><Onboarding /></ProtectedRoute>
            } />

            {/* Chat & Assessment — open to guests AND authenticated users */}
            <Route path="/chat" element={
              <GuestAllowedRoute><Chat /></GuestAllowedRoute>
            } />
            <Route path="/assessment" element={
              <GuestAllowedRoute><Assessment /></GuestAllowedRoute>
            } />

            {/* Default: go to login (welcome screen) */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
