import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Zap, Trophy, Calendar, Users, Shield, Star } from 'lucide-react';

const DIFFICULTIES = [
  { key: 'easy', label: 'Easy', icon: '🌱', desc: '30-35 empty cells', mult: '1×', color: '#4ade80' },
  { key: 'medium', label: 'Medium', icon: '🔥', desc: '40-45 empty cells', mult: '1.5×', color: '#fbbf24' },
  { key: 'hard', label: 'Hard', icon: '💎', desc: '50-54 empty cells', mult: '2×', color: '#f87171' },
  { key: 'expert', label: 'Expert', icon: '👑', desc: '55-58 empty cells', mult: '3×', color: '#a855f7' },
];

const FEATURES = [
  { icon: '🎯', title: 'Smart Scoring', desc: 'Score based on time, difficulty and hints used. Reveal solution = 0 points.' },
  { icon: '🏆', title: 'Global Leaderboard', desc: 'Compete with players worldwide. Filter by difficulty and time period.' },
  { icon: '📅', title: 'Daily Challenge', desc: 'One puzzle per day for all players. Build your daily streak!' },
  { icon: '💡', title: 'Hint System', desc: 'Up to 3 hints per game. Each reduces your final score.' },
  { icon: '👤', title: 'Guest Play', desc: 'Play without signing up. Create an account to save your progress.' },
  { icon: '🔐', title: 'Google Sign-In', desc: 'Quick sign-in with Google. Email verification for extra security.' },
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const startGame = (difficulty) => {
    navigate(`/game/new?difficulty=${difficulty}`);
  };

  return (
    <div>
      {/* Hero */}
      <section className="hero fade-in">
        <div style={{ marginBottom: 16 }}>
          <span style={{ fontSize: '4rem' }}>🎯</span>
        </div>
        <h1>
          Master the Art of{' '}
          <span className="gradient-text">Sudoku</span>
        </h1>
        <p>
          Challenge your mind with four difficulty levels, compete on global leaderboards,
          and tackle a fresh daily challenge every day.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary btn-lg" onClick={() => startGame('medium')}>
            <Zap size={18} /> Play Now
          </button>
          {!user && (
            <button className="btn btn-outline btn-lg" onClick={() => navigate('/register')}>
              Create Account
            </button>
          )}
        </div>
        {!user && (
          <p style={{ marginTop: 16, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            🎮 Guest play available — no account needed!
          </p>
        )}
      </section>

      {/* Difficulty Selector */}
      <section className="page" style={{ paddingTop: 0 }}>
        <h2 style={{ textAlign: 'center', marginBottom: 8, fontSize: '1.5rem', fontWeight: 700 }}>
          Choose Your Challenge
        </h2>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: 32 }}>
          Higher difficulty = more score multiplier
        </p>
        <div className="difficulty-grid">
          {DIFFICULTIES.map((d) => (
            <div
              key={d.key}
              className="difficulty-card"
              style={{ '--diff-color': d.color }}
              onClick={() => startGame(d.key)}
            >
              <div className="diff-icon">{d.icon}</div>
              <div className="diff-name" style={{ color: d.color }}>{d.label}</div>
              <div className="diff-desc">{d.desc}</div>
              <div className="diff-multiplier">Score ×{d.mult}</div>
            </div>
          ))}
        </div>

        {/* Features */}
        <h2 style={{ textAlign: 'center', margin: '64px 0 32px', fontSize: '1.5rem', fontWeight: 700 }}>
          Everything You Need
        </h2>
        <div className="features-grid">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature-card">
              <div className="feature-icon">{f.icon}</div>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
