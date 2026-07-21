import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { scoreAPI } from '../api';
import { User, LogOut, Trophy, Clock, Zap, Target, Flame, Star } from 'lucide-react';
import toast from 'react-hot-toast';

const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const getInitials = (name = '') => name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

const DIFF_COLORS = { easy: '#4ade80', medium: '#fbbf24', hard: '#f87171', expert: '#a855f7' };

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [scores, setScores] = useState([]);
  const [rank, setRank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    Promise.all([scoreAPI.getMyStats(), scoreAPI.getMyScores(), scoreAPI.getMyRank('all')])
      .then(([statsRes, scoresRes, rankRes]) => {
        setStats(statsRes.data.stats);
        setScores(scoresRes.data.scores);
        setRank(rankRes.data.rank);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out!');
    navigate('/');
  };

  if (!user) return null;
  if (loading) return <div className="loading-page"><div className="spinner" /><p>Loading profile...</p></div>;

  const statCards = [
    { icon: <Target size={20} color="var(--primary)" />, value: stats?.gamesPlayed || 0, label: 'Games Played' },
    { icon: <Trophy size={20} color="var(--warning)" />, value: stats?.gamesWon || 0, label: 'Games Won' },
    { icon: <Zap size={20} color="var(--accent)" />, value: `${stats?.winRate || 0}%`, label: 'Win Rate' },
    { icon: <Clock size={20} color="#a855f7" />, value: formatTime(stats?.avgTime || 0), label: 'Avg Time' },
    { icon: <Flame size={20} color="#f97316" />, value: stats?.dailyStreak || 0, label: 'Daily Streak' },
    { icon: <Star size={20} color="var(--warning)" />, value: rank ? `#${rank}` : '—', label: 'Global Rank' },
  ];

  return (
    <div className="page fade-in">
      {/* Profile Header */}
      <div className="profile-header">
        <div className="avatar avatar-xl">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} referrerPolicy="no-referrer" />
          ) : (
            getInitials(user.name)
          )}
        </div>
        <div className="profile-info" style={{ flex: 1 }}>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          {user.isVerified ? (
            <span style={{ color: 'var(--success)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
              ✅ Verified
            </span>
          ) : (
            <span style={{ color: 'var(--warning)', fontSize: '0.8rem', marginTop: 4, display: 'block' }}>
              ⚠️ Email not verified
            </span>
          )}
          {(stats?.dailyStreak || 0) > 0 && (
            <div className="streak-badge">
              <Flame size={14} /> {stats.dailyStreak} day streak
            </div>
          )}
        </div>
        <button className="btn btn-outline btn-sm" onClick={handleLogout}>
          <LogOut size={14} /> Logout
        </button>
      </div>

      {/* Stats Grid */}
      <h2 style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: 16 }}>Your Stats</h2>
      <div className="stats-grid" style={{ marginBottom: 32 }}>
        {statCards.map((s) => (
          <div key={s.label} className="stat-card">
            <div style={{ marginBottom: 4 }}>{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Best Scores Per Difficulty */}
      <h2 style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: 16 }}>Best Scores</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 32 }}>
        {['easy', 'medium', 'hard', 'expert'].map((d) => (
          <div key={d} className="card" style={{ textAlign: 'center', borderColor: DIFF_COLORS[d] + '44', padding: 20 }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 600, color: DIFF_COLORS[d], marginBottom: 8, letterSpacing: '0.5px' }}>
              {d}
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: DIFF_COLORS[d], fontFamily: 'JetBrains Mono, monospace' }}>
              {(stats?.bestScores?.[d] || 0).toLocaleString()}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>points</div>
          </div>
        ))}
      </div>

      {/* Recent Games */}
      <h2 style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: 16 }}>Recent Games</h2>
      {scores.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>
          <Trophy size={36} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
          <p>No games completed yet.</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/game/new?difficulty=easy')}>
            Play Your First Game
          </button>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="leaderboard-table" id="recent-games-table">
            <thead>
              <tr>
                <th>Difficulty</th>
                <th>Score</th>
                <th>Time</th>
                <th>Hints</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s) => (
                <tr key={s._id}>
                  <td><span className={`badge badge-${s.difficulty}`}>{s.difficulty} {s.isDaily ? '📅' : ''}</span></td>
                  <td>
                    <span style={{ fontWeight: 700, color: s.score === 0 ? 'var(--text-muted)' : 'var(--primary)', fontFamily: 'JetBrains Mono, monospace' }}>
                      {s.score === 0 && s.solutionRevealed ? '0 (revealed)' : s.score.toLocaleString()}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-secondary)' }}>{formatTime(s.timeElapsed)}</td>
                  <td style={{ textAlign: 'center' }}>{s.hintsUsed}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{new Date(s.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
