import { useState, useEffect } from 'react';
import { scoreAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import { Trophy, Clock, Lightbulb, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const DIFFICULTIES = ['all', 'easy', 'medium', 'hard', 'expert'];
const PERIODS = ['alltime', 'weekly', 'today'];

const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const getInitials = (name = '') => name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};
const rowVariants = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

export default function Leaderboard() {
  const { user } = useAuth();
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [difficulty, setDifficulty] = useState('all');
  const [period, setPeriod] = useState('alltime');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setLoading(true);
    scoreAPI.getLeaderboard({ difficulty, period, page })
      .then(({ data }) => {
        setScores(data.leaderboard);
        setTotalPages(data.totalPages);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [difficulty, period, page]);

  const top3 = page === 1 ? scores.slice(0, 3) : [];
  const restScores = page === 1 ? scores.slice(3) : scores;

  return (
    <motion.div initial="hidden" animate="show" variants={containerVariants} className="page">
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <motion.h1 variants={rowVariants} style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: 8, filter: 'drop-shadow(0 0 10px rgba(251,191,36,0.3))' }}>
          <Trophy size={36} style={{ display: 'inline', marginRight: 12, color: 'var(--warning)', transform: 'translateY(-4px)' }} />
          Global Leaderboard
        </motion.h1>
        <motion.p variants={rowVariants} style={{ color: 'var(--text-muted)' }}>Top players across all difficulties</motion.p>
      </div>

      {/* Filters */}
      <motion.div variants={rowVariants} className="filters-container">
        <div className="filter-group glass-card">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              className={`filter-btn ${difficulty === d ? 'active' : ''}`}
              onClick={() => { setDifficulty(d); setPage(1); }}
            >
              {d}
            </button>
          ))}
        </div>
        <div className="filter-group glass-card">
          {PERIODS.map((p) => (
            <button
              key={p}
              className={`filter-btn ${period === p ? 'active' : ''}`}
              onClick={() => { setPeriod(p); setPage(1); }}
            >
              {p === 'alltime' ? 'All Time' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Podium for Top 3 */}
      {top3.length > 0 && !loading && (
        <motion.div variants={containerVariants} className="podium-container">
          {/* Rank 2 */}
          {top3[1] && (
            <motion.div variants={rowVariants} className="podium-step step-2">
              <div className="podium-avatar"><div className="avatar avatar-lg">{top3[1].avatar ? <img src={top3[1].avatar} alt="" /> : getInitials(top3[1].username)}</div></div>
              <div className="podium-name">{top3[1].username}</div>
              <div className="podium-score">{top3[1].score.toLocaleString()}</div>
              <div className="podium-bar rank-2-bar">🥈 2nd</div>
            </motion.div>
          )}
          {/* Rank 1 */}
          {top3[0] && (
            <motion.div variants={rowVariants} className="podium-step step-1">
              <div className="podium-avatar crown"><div className="avatar avatar-xl">{top3[0].avatar ? <img src={top3[0].avatar} alt="" /> : getInitials(top3[0].username)}</div></div>
              <div className="podium-name">{top3[0].username}</div>
              <div className="podium-score">{top3[0].score.toLocaleString()}</div>
              <div className="podium-bar rank-1-bar">🥇 1st</div>
            </motion.div>
          )}
          {/* Rank 3 */}
          {top3[2] && (
            <motion.div variants={rowVariants} className="podium-step step-3">
              <div className="podium-avatar"><div className="avatar avatar-lg">{top3[2].avatar ? <img src={top3[2].avatar} alt="" /> : getInitials(top3[2].username)}</div></div>
              <div className="podium-name">{top3[2].username}</div>
              <div className="podium-score">{top3[2].score.toLocaleString()}</div>
              <div className="podium-bar rank-3-bar">🥉 3rd</div>
            </motion.div>
          )}
        </motion.div>
      )}

      {/* Table */}
      <motion.div variants={rowVariants} className="card glass-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="loading-page" style={{ height: 300 }}>
            <div className="spinner" />
          </div>
        ) : scores.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
            <Trophy size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
            <p>No scores yet. Be the first!</p>
          </div>
        ) : (
          <table className="leaderboard-table" id="leaderboard-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Player</th>
                <th>Score</th>
                <th><Clock size={12} style={{ display: 'inline' }} /> Time</th>
                <th><Lightbulb size={12} style={{ display: 'inline' }} /> Hints</th>
                <th><Calendar size={12} style={{ display: 'inline' }} /> Date</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {restScores.map((s, i) => (
                  <motion.tr 
                    key={`${s.userId}-${s.date}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={user && s.userId === user._id ? 'my-row' : ''}
                  >
                    <td>
                      <span className="rank-badge">{s.rank}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar avatar-sm">
                          {s.avatar ? <img src={s.avatar} alt={s.username} referrerPolicy="no-referrer" /> : getInitials(s.username)}
                        </div>
                        <span style={{ fontWeight: 600 }}>
                          {s.username}
                          {user && s.userId === user._id && <span className="badge badge-easy" style={{ marginLeft: 8 }}>You</span>}
                        </span>
                      </div>
                    </td>
                    <td><span className="score-text">{s.score.toLocaleString()}</span></td>
                    <td className="mono-text">{formatTime(s.timeElapsed)}</td>
                    <td style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>{s.hintsUsed}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{new Date(s.date).toLocaleDateString()}</td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        )}
      </motion.div>

      {/* Pagination */}
      {totalPages > 1 && (
        <motion.div variants={rowVariants} style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
          <button className="btn btn-outline btn-sm glass-hover" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
          <span className="glass-card" style={{ padding: '6px 14px', color: 'var(--text-primary)', fontSize: '0.875rem', borderRadius: 'var(--radius-md)' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-outline btn-sm glass-hover" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next →</button>
        </motion.div>
      )}
    </motion.div>
  );
}
