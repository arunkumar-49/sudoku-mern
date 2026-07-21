import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dailyAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Calendar, Trophy, Clock, CheckCircle, Star } from 'lucide-react';

const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const getInitials = (name = '') => name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

function Countdown({ seconds }) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return (
    <span className="daily-countdown">
      {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </span>
  );
}

export default function Daily() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dailyInfo, setDailyInfo] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    Promise.all([dailyAPI.getToday(), dailyAPI.getLeaderboard()])
      .then(([dailyRes, lbRes]) => {
        setDailyInfo(dailyRes.data);
        setCountdown(dailyRes.data.secondsUntilNext || 0);
        setLeaderboard(lbRes.data.leaderboard || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!countdown) return;
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  const handleStart = async () => {
    if (!user) { navigate('/login', { state: { from: { pathname: '/daily' } } }); return; }
    setStarting(true);
    try {
      const { data } = await dailyAPI.startGame();
      navigate(`/game/${data.game._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start daily challenge');
    } finally {
      setStarting(false);
    }
  };

  const handleResume = () => {
    if (dailyInfo?.existingGameId) navigate(`/game/${dailyInfo.existingGameId}`);
  };

  const rankIcon = (r) => r === 1 ? '🥇' : r === 2 ? '🥈' : r === 3 ? '🥉' : r;

  if (loading) return <div className="loading-page"><div className="spinner" /><p>Loading daily challenge...</p></div>;

  return (
    <div className="page fade-in">
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 8 }}>
          <Calendar size={28} style={{ display: 'inline', marginRight: 8, color: 'var(--accent)' }} />
          Daily Challenge
        </h1>
        <p style={{ color: 'var(--text-muted)' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Main Banner */}
      <div className="daily-banner" style={{ marginBottom: 32 }}>
        <div style={{ fontSize: '3rem', marginBottom: 16 }}>📅</div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 8 }}>Today's Puzzle</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
          One puzzle for all players. Solve it fastest to top the daily leaderboard!
        </p>

        {dailyInfo?.alreadyPlayed ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--success)', fontWeight: 600 }}>
              <CheckCircle size={20} /> You completed today's challenge!
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Next puzzle in:</p>
            <Countdown seconds={countdown} />
          </div>
        ) : dailyInfo?.existingGameId ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <p style={{ color: 'var(--text-secondary)' }}>You have an in-progress game!</p>
            <button id="daily-resume" className="btn btn-accent btn-lg" onClick={handleResume}>
              Resume Challenge
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', gap: 24, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              <span>👥 {dailyInfo?.daily?.participantCount || 0} players today</span>
              <span>🎯 Difficulty: {dailyInfo?.daily?.difficulty}</span>
            </div>
            <button
              id="daily-start"
              className="btn btn-primary btn-lg"
              onClick={handleStart}
              disabled={starting}
              style={{ minWidth: 200 }}
            >
              {starting ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : <><Star size={18} /> Start Challenge</>}
            </button>
            {!user && (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                ⚠️ Login required to participate & save score
              </p>
            )}
          </div>
        )}
      </div>

      {/* Daily Leaderboard */}
      <div>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Trophy size={20} color="var(--warning)" /> Today's Leaderboard
        </h2>
        {leaderboard.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>
            <Trophy size={36} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
            <p>No completions yet. Be the first!</p>
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="leaderboard-table" id="daily-leaderboard-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player</th>
                  <th>Score</th>
                  <th><Clock size={12} style={{ display: 'inline' }} /> Time</th>
                  <th>Hints</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((s) => (
                  <tr key={`${s.username}-${s.rank}`} className={user && s.userId === user._id ? 'my-row' : ''}>
                    <td><span className={`rank-badge ${s.rank <= 3 ? `rank-${s.rank}` : ''}`}>{rankIcon(s.rank)}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div className="avatar avatar-sm">
                          {s.avatar ? <img src={s.avatar} alt={s.username} referrerPolicy="no-referrer" /> : getInitials(s.username)}
                        </div>
                        <span style={{ fontWeight: 600 }}>{s.username}</span>
                      </div>
                    </td>
                    <td><span style={{ fontWeight: 700, color: 'var(--primary)', fontFamily: 'JetBrains Mono, monospace' }}>{s.score.toLocaleString()}</span></td>
                    <td style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-secondary)' }}>{formatTime(s.timeElapsed)}</td>
                    <td style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>{s.hintsUsed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
