import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const [accessToken, setAccessToken] = useState(localStorage.getItem('accessToken'));

  // Set axios default auth header
  useEffect(() => {
    if (accessToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [accessToken]);

  // Load user on mount
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('accessToken');
      // Check if previously chose guest mode
      const guestMode = sessionStorage.getItem('guestMode');
      if (!token) {
        if (guestMode === 'true') {
          setIsGuest(true);
        }
        setLoading(false);
        return;
      }

      try {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await axios.get(`${API_URL}/auth/me`);
        setUser(res.data.user);
        setAccessToken(token);
      } catch (error) {
        // Try to refresh token
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          try {
            const refreshRes = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
            const { accessToken: newAccess, refreshToken: newRefresh } = refreshRes.data;
            localStorage.setItem('accessToken', newAccess);
            localStorage.setItem('refreshToken', newRefresh);
            setAccessToken(newAccess);
            axios.defaults.headers.common['Authorization'] = `Bearer ${newAccess}`;
            const userRes = await axios.get(`${API_URL}/auth/me`);
            setUser(userRes.data.user);
          } catch (refreshError) {
            // Refresh failed - clear tokens
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            setAccessToken(null);
          }
        } else {
          localStorage.removeItem('accessToken');
          setAccessToken(null);
        }
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const continueAsGuest = useCallback(() => {
    sessionStorage.setItem('guestMode', 'true');
    setIsGuest(true);
    setUser(null);
  }, []);

  const register = useCallback(async (userData) => {
    const res = await axios.post(`${API_URL}/auth/register`, userData);
    const { user: newUser, accessToken: token, refreshToken } = res.data;

    localStorage.setItem('accessToken', token);
    localStorage.setItem('refreshToken', refreshToken);
    setAccessToken(token);
    setUser(newUser);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    return newUser;
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await axios.post(`${API_URL}/auth/login`, { email, password });
    const { user: loggedInUser, accessToken: token, refreshToken } = res.data;

    localStorage.setItem('accessToken', token);
    localStorage.setItem('refreshToken', refreshToken);
    setAccessToken(token);
    setUser(loggedInUser);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    return loggedInUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      await axios.post(`${API_URL}/auth/logout`, { refreshToken });
    } catch (error) {
      // Ignore logout errors
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      sessionStorage.removeItem('guestMode');
      setAccessToken(null);
      setUser(null);
      setIsGuest(false);
      delete axios.defaults.headers.common['Authorization'];
    }
  }, []);

  const exitGuestMode = useCallback(() => {
    sessionStorage.removeItem('guestMode');
    setIsGuest(false);
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser(prev => ({ ...prev, ...updatedUser }));
  }, []);

  const completeOnboarding = useCallback(async (onboardingData) => {
    const res = await axios.put(`${API_URL}/auth/onboarding`, onboardingData);
    setUser(prev => ({ ...prev, onboardingCompleted: true, onboardingData: res.data.user.onboardingData }));
    return res.data;
  }, []);

  const updatePreferences = useCallback(async (preferences) => {
    const res = await axios.put(`${API_URL}/auth/preferences`, preferences);
    setUser(prev => ({ ...prev, preferences: res.data.preferences }));
    return res.data;
  }, []);

  const value = {
    user,
    loading,
    accessToken,
    isAuthenticated: !!user,
    isGuest,
    continueAsGuest,
    exitGuestMode,
    register,
    login,
    logout,
    updateUser,
    completeOnboarding,
    updatePreferences
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
