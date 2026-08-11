import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { gameAPI } from '../api';
import toast from 'react-hot-toast';
import { RotateCcw, Lightbulb, Eye, Pencil, Trash2, ChevronLeft, CheckCircle, Pause, Play } from 'lucide-react';
import confetti from 'canvas-confetti';

const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const TIME_LIMITS = { easy: 900, medium: 720, hard: 600, expert: 480 };

function WinModal({ score, timeElapsed, hintsUsed, difficulty, onClose, onNewGame }) {
  return (
    <div className="modal-overlay">
      <div className="modal win-modal scale-in" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '3rem', marginBottom: 8 }}>🎉</div>
        <h2 className="modal-title">Puzzle Solved!</h2>
        <div className="score-display">{score.toLocaleString()}</div>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>points earned</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Time', value: formatTime(timeElapsed) },
            { label: 'Hints', value: hintsUsed },
            { label: 'Level', value: difficulty?.charAt(0).toUpperCase() + difficulty?.slice(1) },
          ].map((s) => (
            <div key={s.label} className="stat-card">
              <div className="stat-value" style={{ fontSize: '1.2rem' }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>View Board</button>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={onNewGame}>New Game</button>
        </div>
      </div>
    </div>
  );
}

function ConfirmModal({ title, message, onConfirm, onCancel, confirmLabel = 'Confirm', danger = false }) {
  return (
    <div className="modal-overlay">
      <div className="modal scale-in">
        <h2 className="modal-title">{title}</h2>
        <p className="modal-desc">{message}</p>
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={onCancel}>Cancel</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export default function Game() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [game, setGame] = useState(null);
  const [board, setBoard] = useState(Array(81).fill(0));
  const [notes, setNotes] = useState(Array(81).fill([]));
  const [selected, setSelected] = useState(null);
  const [conflicts, setConflicts] = useState(new Set());
  const [noteMode, setNoteMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timer, setTimer] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [winData, setWinData] = useState(null);
  const [showSolutionConfirm, setShowSolutionConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [solution, setSolution] = useState(null); // revealed solution
  const [history, setHistory] = useState([]);

  const timerRef = useRef(null);
  const saveRef = useRef(null);

  // ── Load / Create Game ─────────────────────────────────────────────────────
  useEffect(() => {
    const loadGame = async () => {
      try {
        if (id === 'new') {
          const difficulty = searchParams.get('difficulty') || 'medium';
          const { data } = await gameAPI.newGame(difficulty);
          setGame(data.game);
          setBoard([...data.game.currentState]);
          setHintsUsed(data.game.hintsUsed || 0);
          setTimer(data.game.timeElapsed || 0);
          navigate(`/game/${data.game._id}`, { replace: true });
        } else {
          const { data } = await gameAPI.getGame(id);
          setGame(data.game);
          setBoard([...data.game.currentState]);
          setNotes(data.game.notes?.length ? data.game.notes : Array(81).fill([]));
          setHintsUsed(data.game.hintsUsed || 0);
          setTimer(data.game.timeElapsed || 0);
          if (data.game.status !== 'active') setTimerActive(false);
        }
      } catch {
        toast.error('Failed to load game');
        navigate('/');
      } finally {
        setLoading(false);
        setTimerActive(true);
      }
    };
    loadGame();
  }, [id]);

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (timerActive && !isPaused && !solution) {
      timerRef.current = setInterval(() => setTimer((t) => t + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [timerActive, isPaused, solution]);

  // ── Auto-save every 30s ────────────────────────────────────────────────────
  useEffect(() => {
    if (!game || game.status !== 'active' || isPaused) return;
    saveRef.current = setInterval(() => {
      gameAPI.saveGame(game._id, { currentState: board, notes, timeElapsed: timer, hintsUsed }).catch(() => {});
    }, 30000);
    return () => clearInterval(saveRef.current);
  }, [game, board, notes, timer, hintsUsed, isPaused]);

  // ── Conflict Detection ─────────────────────────────────────────────────────
  const detectConflicts = useCallback((b) => {
    const conflictSet = new Set();
    for (let i = 0; i < 81; i++) {
      if (!b[i]) continue;
      const row = Math.floor(i / 9), col = i % 9;
      for (let j = 0; j < 81; j++) {
        if (i === j || !b[j] || b[i] !== b[j]) continue;
        const r2 = Math.floor(j / 9), c2 = j % 9;
        const sameRow = row === r2;
        const sameCol = col === c2;
        const sameBox = Math.floor(row / 3) === Math.floor(r2 / 3) && Math.floor(col / 3) === Math.floor(c2 / 3);
        if (sameRow || sameCol || sameBox) { conflictSet.add(i); conflictSet.add(j); }
      }
    }
    setConflicts(conflictSet);
  }, []);

  useEffect(() => { detectConflicts(board); }, [board]);

  // ── Input Number ───────────────────────────────────────────────────────────
  const inputNumber = useCallback((num) => {
    if (selected === null || !game || isPaused || solution) return;
    if (game.puzzle[selected] !== 0) return; // given cell

    if (noteMode) {
      const newNotes = notes.map((n, i) => {
        if (i !== selected) return n;
        if (n.includes(num)) return n.filter((x) => x !== num);
        return [...n, num].sort();
      });
      setNotes(newNotes);
      return;
    }

    setHistory((h) => [...h, board]);
    const newBoard = [...board];
    newBoard[selected] = newBoard[selected] === num ? 0 : num;
    setBoard(newBoard);

    // Apply animation class temporarily
    const cellEl = document.getElementById(`cell-${selected}`);
    if (cellEl && num !== 0) {
      cellEl.classList.remove('pop-anim');
      void cellEl.offsetWidth; // trigger reflow
      cellEl.classList.add('pop-anim');
    }
  }, [selected, game, board, notes, noteMode, isPaused, solution]);

  // ── Keyboard Input ─────────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (isPaused || solution) return;
      if (e.key >= '1' && e.key <= '9') inputNumber(parseInt(e.key));
      if (e.key === 'Backspace' || e.key === 'Delete') inputNumber(0);
      if (selected !== null) {
        const moves = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
        if (moves[e.key] !== undefined) {
          setSelected((s) => {
            const next = s + moves[e.key];
            return next >= 0 && next < 81 ? next : s;
          });
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [inputNumber, selected, isPaused, solution]);

  // ── Hint ───────────────────────────────────────────────────────────────────
  const handleHint = async () => {
    if (!game || hintsUsed >= 3 || isPaused) return;
    try {
      const { data } = await gameAPI.getHint(game._id, board);
      const newBoard = [...board];
      newBoard[data.hint.index] = data.hint.value;
      setBoard(newBoard);
      setHintsUsed(data.hintsUsed);
      setSelected(data.hint.index);
      toast.success(`Hint used! ${data.hintsRemaining} remaining`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'No hints available');
    }
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (conflicts.size > 0) { toast.error('Fix conflicts before submitting!'); return; }
    const empties = board.filter((v) => v === 0).length;
    if (empties > 0) { toast.error(`${empties} cells still empty!`); return; }

    setSubmitting(true);
    try {
      const { data } = await gameAPI.submitGame(game._id, { currentState: board, timeElapsed: timer, hintsUsed });
      setTimerActive(false);
      setWinData({ score: data.score, timeElapsed: timer, hintsUsed });
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6c63ff', '#3ecfcf', '#4ade80', '#fbbf24']
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Reveal Solution ────────────────────────────────────────────────────────
  const handleRevealSolution = async () => {
    setShowSolutionConfirm(false);
    try {
      const { data } = await gameAPI.revealSolution(game._id);
      setSolution(data.solution);
      setBoard(data.solution);
      setTimerActive(false);
      toast('Solution revealed. No score awarded.', { icon: '👀' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reveal solution');
    }
  };

  // ── Reset ──────────────────────────────────────────────────────────────────
  const handleReset = () => {
    setShowResetConfirm(false);
    setBoard([...game.puzzle]);
    setNotes(Array(81).fill([]));
    setHistory([]);
    toast('Board reset!', { icon: '🔄' });
  };

  // ── Undo ───────────────────────────────────────────────────────────────────
  const handleUndo = () => {
    if (!history.length || isPaused) return;
    setBoard(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
  };

  // ── Cell highlighting ──────────────────────────────────────────────────────
  const getCellClass = (idx) => {
    if (!game) return 'sudoku-cell';
    const isGiven = game.puzzle[idx] !== 0;
    const isSelected = selected === idx;
    const val = board[idx];
    const selVal = selected !== null ? board[selected] : null;
    const selRow = selected !== null ? Math.floor(selected / 9) : -1;
    const selCol = selected !== null ? selected % 9 : -1;
    const selBox = selected !== null ? [Math.floor(selRow / 3), Math.floor(selCol / 3)] : [-1, -1];
    const row = Math.floor(idx / 9), col = idx % 9;
    const sameBox = Math.floor(row / 3) === selBox[0] && Math.floor(col / 3) === selBox[1];
    const isHighlighted = selVal && val === selVal && !isSelected;
    const isRelated = !isSelected && (row === selRow || col === selCol || sameBox);

    let cls = 'sudoku-cell';
    if (isGiven) cls += ' given';
    if (isSelected) cls += ' selected';
    else if (isHighlighted) cls += ' highlighted';
    else if (isRelated) cls += ' related';
    if (conflicts.has(idx)) cls += ' conflict';
    if (solution && idx >= 0) cls += ' correct';
    return cls;
  };

  const timerClass = `game-timer${timer > TIME_LIMITS[game?.difficulty] * 0.85 ? ' warning' : ''}${timer > TIME_LIMITS[game?.difficulty] ? ' danger' : ''}`;
  const numCounts = Array.from({ length: 9 }, (_, i) => board.filter((v) => v === i + 1).length);
  const progress = Math.min(100, Math.round((board.filter((v) => v !== 0).length / 81) * 100));

  if (loading) return <div className="loading-page"><div className="spinner" /><p>Loading puzzle...</p></div>;
  if (!game) return null;

  return (
    <div className="page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
      {/* Header */}
      <div style={{ width: 'min(480px, 92vw)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>
          <ChevronLeft size={16} /> Home
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className={`badge badge-${game.difficulty}`}>{game.difficulty}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-card)', padding: '4px 8px 4px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <span className={timerClass} id="game-timer" style={{ border: 'none', padding: 0, minWidth: '60px' }}>{formatTime(timer)}</span>
            {!solution && (
              <button className="btn btn-ghost btn-sm" style={{ padding: '6px' }} onClick={() => setIsPaused(!isPaused)}>
                {isPaused ? <Play size={16} /> : <Pause size={16} />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="progress-container">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="progress-text">{progress}% Completed</div>
      </div>

      {/* Board */}
      <div className="sudoku-board-wrapper">
        <div className={`sudoku-board ${isPaused ? 'paused' : ''}`} id="sudoku-board">
          {board.map((val, idx) => (
            <div
              key={idx}
              className={getCellClass(idx)}
              onClick={() => { if (!solution && !isPaused) setSelected(idx); }}
              id={`cell-${idx}`}
            >
              {noteMode && !val && notes[idx]?.length > 0 ? (
                <div className="cell-notes">
                  {Array.from({ length: 9 }, (_, n) => (
                    <div key={n} className={`cell-note ${notes[idx].includes(n + 1) ? 'active' : ''}`}>
                      {notes[idx].includes(n + 1) ? n + 1 : ''}
                    </div>
                  ))}
                </div>
              ) : (
                val || ''
              )}
            </div>
          ))}
        </div>
        {isPaused && (
          <div className="pause-overlay fade-in">
            <Pause size={48} className="pause-icon" />
            <h3>Game Paused</h3>
            <p>Your timer is stopped and board is hidden.</p>
            <button className="btn btn-primary" onClick={() => setIsPaused(false)} style={{ marginTop: 16 }}>
              <Play size={16} /> Resume Game
            </button>
          </div>
        )}
      </div>

      {/* Controls */}
      {!solution && (
        <>
          <div className="game-controls">
            <button className="control-btn" onClick={handleUndo} title="Undo" disabled={isPaused}><RotateCcw size={20} /><span>Undo</span></button>
            <button className={`control-btn ${noteMode ? 'active' : ''}`} onClick={() => setNoteMode(!noteMode)} title="Notes" disabled={isPaused}><Pencil size={20} /><span>Notes</span></button>
            <button className="control-btn" onClick={() => { if (selected !== null && game.puzzle[selected] === 0) { const b = [...board]; b[selected] = 0; setBoard(b); } }} title="Erase" disabled={isPaused}><Trash2 size={20} /><span>Erase</span></button>
            <button className="control-btn" onClick={handleHint} title="Hint" style={{ opacity: (hintsUsed >= 3 || isPaused) ? 0.4 : 1 }} disabled={isPaused}><Lightbulb size={20} /><span>Hint ({3 - hintsUsed})</span></button>
            <button className="control-btn" onClick={() => setShowResetConfirm(true)} title="Reset" disabled={isPaused}><RotateCcw size={20} /><span>Reset</span></button>
          </div>

          {/* Numpad */}
          <div className="numpad" id="numpad">
            {Array.from({ length: 9 }, (_, i) => {
              const count = numCounts[i];
              const remaining = 9 - count;
              const isFilled = remaining <= 0;
              return (
                <button
                  key={i + 1}
                  className={`numpad-btn ${isFilled ? 'filled' : ''}`}
                  onClick={() => inputNumber(i + 1)}
                  disabled={isPaused || isFilled}
                  id={`num-${i + 1}`}
                >
                  {i + 1}
                  {!isFilled && <span className="numpad-badge">{remaining}</span>}
                </button>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 12, width: 'min(480px, 92vw)' }}>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowSolutionConfirm(true)} disabled={isPaused}>
              <Eye size={16} /> Show Solution
            </button>
            <button
              id="submit-btn"
              className="btn btn-primary"
              style={{ flex: 2 }}
              onClick={handleSubmit}
              disabled={submitting || conflicts.size > 0 || isPaused}
            >
              {submitting ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <><CheckCircle size={16} /> Submit</>}
            </button>
          </div>

          {!user && (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              🎮 Playing as Guest — <a href="/register">Sign up</a> to save your score!
            </p>
          )}
        </>
      )}

      {/* Modals */}
      {winData && (
        <WinModal
          {...winData}
          difficulty={game.difficulty}
          onClose={() => setWinData(null)}
          onNewGame={() => navigate(`/game/new?difficulty=${game.difficulty}`)}
        />
      )}
      {showSolutionConfirm && (
        <ConfirmModal
          title="Reveal Solution?"
          message="Revealing the solution will end this game with 0 score. Are you sure?"
          confirmLabel="Yes, show solution"
          danger
          onConfirm={handleRevealSolution}
          onCancel={() => setShowSolutionConfirm(false)}
        />
      )}
      {showResetConfirm && (
        <ConfirmModal
          title="Reset Board?"
          message="This will clear all your entries and start fresh. Your timer continues."
          confirmLabel="Reset"
          danger
          onConfirm={handleReset}
          onCancel={() => setShowResetConfirm(false)}
        />
      )}
    </div>
  );
}

