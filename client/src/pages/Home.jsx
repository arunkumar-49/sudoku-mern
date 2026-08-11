import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Zap } from 'lucide-react';
import { motion } from 'framer-motion';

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

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const startGame = (difficulty) => {
    navigate(`/game/new?difficulty=${difficulty}`);
  };

  return (
    <motion.div initial="hidden" animate="show" variants={containerVariants}>
      {/* Hero */}
      <section className="hero">
        <motion.div variants={itemVariants} style={{ marginBottom: 16 }}>
          <span style={{ fontSize: '4rem', filter: 'drop-shadow(0 0 20px rgba(108,99,255,0.6))' }}>🎯</span>
        </motion.div>
        <motion.h1 variants={itemVariants}>
          Master the Art of{' '}
          <span className="gradient-text">Sudoku</span>
        </motion.h1>
        <motion.p variants={itemVariants}>
          Challenge your mind with four difficulty levels, compete on global leaderboards,
          and tackle a fresh daily challenge every day.
        </motion.p>
        <motion.div variants={itemVariants} style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary btn-lg pulse-hover" onClick={() => startGame('medium')}>
            <Zap size={18} /> Play Now
          </button>
          {!user && (
            <button className="btn btn-outline btn-lg glass-hover" onClick={() => navigate('/register')}>
              Create Account
            </button>
          )}
        </motion.div>
        {!user && (
          <motion.p variants={itemVariants} style={{ marginTop: 16, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            🎮 Guest play available — no account needed!
          </motion.p>
        )}
      </section>

      {/* Difficulty Selector */}
      <section className="page" style={{ paddingTop: 0 }}>
        <motion.h2 variants={itemVariants} style={{ textAlign: 'center', marginBottom: 8, fontSize: '1.5rem', fontWeight: 700 }}>
          Choose Your Challenge
        </motion.h2>
        <motion.p variants={itemVariants} style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: 32 }}>
          Higher difficulty = more score multiplier
        </motion.p>
        <motion.div className="difficulty-grid" variants={containerVariants}>
          {DIFFICULTIES.map((d) => (
            <motion.div
              key={d.key}
              variants={itemVariants}
              whileHover={{ scale: 1.05, y: -5 }}
              whileTap={{ scale: 0.95 }}
              className="difficulty-card glass-card"
              style={{ '--diff-color': d.color }}
              onClick={() => startGame(d.key)}
            >
              <div className="diff-icon" style={{ filter: `drop-shadow(0 0 10px ${d.color})` }}>{d.icon}</div>
              <div className="diff-name" style={{ color: d.color }}>{d.label}</div>
              <div className="diff-desc">{d.desc}</div>
              <div className="diff-multiplier">Score ×{d.mult}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* Features */}
        <motion.h2 variants={itemVariants} style={{ textAlign: 'center', margin: '64px 0 32px', fontSize: '1.5rem', fontWeight: 700 }}>
          Everything You Need
        </motion.h2>
        <motion.div className="features-grid" variants={containerVariants}>
          {FEATURES.map((f) => (
            <motion.div key={f.title} variants={itemVariants} whileHover={{ y: -5 }} className="feature-card glass-card">
              <div className="feature-icon">{f.icon}</div>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </motion.div>
          ))}
        </motion.div>
      </section>
    </motion.div>
  );
}
