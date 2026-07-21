import { useState, useEffect } from 'react';
import { scoreAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import { Trophy, Clock, Lightbulb, Calendar } from 'lucide-react';

const DIFFICULTIES = ['all', 'easy', 'medium', 'hard', 'expert'];
const PERIODS = ['alltime', 'weekly', 'today'];

const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const getInitials = (name = '') => name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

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

  const rankIcon = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return rank;
  };

  return (
    <div className="page fade-in">
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 8 }}>
          <Trophy size={28} style={{ display: 'inline', marginRight: 8, color: 'var(--warning)' }} />
          Global Leaderboard
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>Top players across all difficulties</p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 24 }}>
        <div style={{ display: 'flex', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 4, gap: 4 }}>
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              id={`filter-diff-${d}`}
              className={`btn btn-sm ${difficulty === d ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => { setDifficulty(d); setPage(1); }}
              style={{ textTransform: 'capitalize' }}
            >
              {d}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 4, gap: 4 }}>
          {PERIODS.map((p) => (
            <button
              key={p}
              id={`filter-period-${p}`}
              className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => { setPeriod(p); setPage(1); }}
            >
              {p === 'alltime' ? 'All Time' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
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
                <th style={{ display: 'none' }}>Difficulty</th>
                <th><Calendar size={12} style={{ display: 'inline' }} /> Date</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s) => (
                <tr key={`${s.userId}-${s.date}`} className={user && s.userId === user._id ? 'my-row' : ''}>
                  <td>
                    <span className={`rank-badge ${s.rank <= 3 ? `rank-${s.rank}` : ''}`}>
                      {rankIcon(s.rank)}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar avatar-sm">
                        {s.avatar ? <img src={s.avatar} alt={s.username} referrerPolicy="no-referrer" /> : getInitials(s.username)}
                      </div>
                      <span style={{ fontWeight: 600 }}>
                        {s.username}
                        {user && s.userId === user._id && <span style={{ color: 'var(--primary)', fontSize: '0.75rem', marginLeft: 6 }}>You</span>}
                      </span>
                    </div>
                  </td>
                  <td><span style={{ fontWeight: 700, color: 'var(--primary)', fontFamily: 'JetBrains Mono, monospace' }}>{s.score.toLocaleString()}</span></td>
                  <td style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-secondary)' }}>{formatTime(s.timeElapsed)}</td>
                  <td style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>{s.hintsUsed}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{new Date(s.date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
          <button className="btn btn-outline btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
          <span style={{ padding: '6px 14px', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Page {page} of {totalPages}</span>
          <button className="btn btn-outline btn-sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next →</button>
        </div>
      )}
    </div>
  );
}
