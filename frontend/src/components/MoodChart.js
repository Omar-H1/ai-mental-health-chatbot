import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Area, AreaChart
} from 'recharts';
import { useAuth } from '../context/AuthContext';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const MOOD_EMOJIS = {
  1: '😭', 2: '😢', 3: '😞', 4: '😕', 5: '😐',
  6: '🙂', 7: '😊', 8: '😄', 9: '😁', 10: '🤩'
};

const MOOD_COLORS = {
  1: '#E53E3E', 2: '#FC8181', 3: '#F6AD55', 4: '#FAF089', 5: '#F6E05E',
  6: '#9AE6B4', 7: '#68D391', 8: '#48BB78', 9: '#38A169', 10: '#276749'
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const score = payload[0].value;
    return (
      <div className="mood-chart-tooltip">
        <p className="tooltip-date">{label}</p>
        <p className="tooltip-score">
          {MOOD_EMOJIS[Math.round(score)]} Score: <strong>{score}/10</strong>
        </p>
        {payload[0].payload.emotion && (
          <p className="tooltip-emotion">Feeling: {payload[0].payload.emotion}</p>
        )}
        {payload[0].payload.note && (
          <p className="tooltip-note">"{payload[0].payload.note}"</p>
        )}
      </div>
    );
  }
  return null;
};

function MoodChart({ compact = false }) {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [period, setPeriod] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { isGuest } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isGuest) {
      fetchMoodHistory();
    } else {
      setLoading(false);
    }
  }, [period, isGuest]);

  const fetchMoodHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${API_URL}/api/mood/history?days=${period}`);
      const formatted = res.data.history.map(entry => ({
        date: new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        score: entry.score,
        emotion: entry.emotion,
        note: entry.note,
        label: entry.label
      }));
      setHistory(formatted);
      setStats(res.data.stats);
    } catch (err) {
      if (err.response?.status === 401) {
        setError('Please log in to view your mood history.');
      } else {
        setError('Failed to load mood history.');
      }
    } finally {
      setLoading(false);
    }
  };

  const getTrendIcon = (trend) => {
    if (trend === 'improving') return '📈';
    if (trend === 'declining') return '📉';
    return '➡️';
  };

  const getTrendLabel = (trend) => {
    if (trend === 'improving') return 'Improving';
    if (trend === 'declining') return 'Needs attention';
    if (trend === 'stable') return 'Stable';
    return 'Not enough data';
  };

  // Guest: show sign-up prompt
  if (isGuest) {
    return (
      <div className="mood-chart-container">
        <div className="mood-chart-empty">
          <p style={{ fontSize: '40px', marginBottom: '12px' }}>📈</p>
          <p style={{ fontWeight: 700, marginBottom: '8px', fontSize: '16px' }}>Track Your Mood Over Time</p>
          <p style={{ marginBottom: '20px', color: 'var(--text-secondary)', fontSize: '14px' }}>
            Create a free account to log your daily mood and see your emotional trends over time.
          </p>
          <button
            className="mood-save-button"
            onClick={() => navigate('/register')}
            style={{ maxWidth: '240px', margin: '0 auto' }}
          >
            ✨ Create Free Account
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mood-chart-container">
        <div className="mood-chart-loading">Loading mood history...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mood-chart-container">
        <div className="mood-chart-error">{error}</div>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="mood-chart-container">
        <div className="mood-chart-empty">
          <p>📊 No mood data yet.</p>
          <p>Start logging your daily mood to see your trends here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`mood-chart-container ${compact ? 'compact' : ''}`}>
      {!compact && (
        <div className="mood-chart-header">
          <h3>📈 Mood History</h3>
          <div className="period-selector">
            {[7, 14, 30, 90].map(days => (
              <button
                key={days}
                className={`period-btn ${period === days ? 'active' : ''}`}
                onClick={() => setPeriod(days)}
                aria-pressed={period === days}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stats row */}
      {stats && !compact && (
        <div className="mood-stats-row">
          <div className="mood-stat">
            <span className="stat-label">Average</span>
            <span className="stat-value">
              {stats.averageScore ? `${MOOD_EMOJIS[Math.round(stats.averageScore)]} ${stats.averageScore}` : 'N/A'}
            </span>
          </div>
          <div className="mood-stat">
            <span className="stat-label">Trend</span>
            <span className="stat-value">
              {getTrendIcon(stats.trend)} {getTrendLabel(stats.trend)}
            </span>
          </div>
          <div className="mood-stat">
            <span className="stat-label">Best Day</span>
            <span className="stat-value">
              {stats.bestDay ? `${MOOD_EMOJIS[stats.bestDay.score]} ${stats.bestDay.score}/10` : 'N/A'}
            </span>
          </div>
          <div className="mood-stat">
            <span className="stat-label">Check-ins</span>
            <span className="stat-value">{stats.totalEntries || 0}</span>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="mood-chart-wrapper" aria-label="Mood history chart">
        <ResponsiveContainer width="100%" height={compact ? 120 : 220}>
          <AreaChart data={history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6B46C1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6B46C1" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: '#718096' }}
              tickLine={false}
              interval={compact ? 'preserveStartEnd' : Math.floor(history.length / 6)}
            />
            <YAxis
              domain={[1, 10]}
              ticks={[1, 3, 5, 7, 10]}
              tick={{ fontSize: 11, fill: '#718096' }}
              tickLine={false}
            />
            {!compact && <Tooltip content={<CustomTooltip />} />}
            <ReferenceLine y={5} stroke="#e2e8f0" strokeDasharray="4 4" />
            <Area
              type="monotone"
              dataKey="score"
              stroke="#6B46C1"
              strokeWidth={2}
              fill="url(#moodGradient)"
              dot={{ fill: '#6B46C1', r: compact ? 2 : 4, strokeWidth: 0 }}
              activeDot={{ r: 6, fill: '#9F7AEA' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Dominant emotion */}
      {stats?.dominantEmotion && !compact && (
        <div className="mood-dominant-emotion">
          Most frequent feeling this period: <strong>{stats.dominantEmotion}</strong>
        </div>
      )}
    </div>
  );
}

export default MoodChart;
