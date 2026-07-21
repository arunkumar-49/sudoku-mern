const Game = require('../models/Game');
const Score = require('../models/Score');
const User = require('../models/User');
const { generatePuzzle, validateSolution, calculateScore } = require('../utils/sudokuEngine');

const TIME_LIMITS = { easy: 900, medium: 720, hard: 600, expert: 480 }; // seconds

// ─── @POST /api/game/new ──────────────────────────────────────────────────────
const newGame = async (req, res, next) => {
  try {
    const { difficulty = 'medium' } = req.body;

    if (!['easy', 'medium', 'hard', 'expert'].includes(difficulty)) {
      return res.status(400).json({ success: false, message: 'Invalid difficulty' });
    }

    const { puzzle, solution } = generatePuzzle(difficulty);

    const game = await Game.create({
      userId: req.user?._id || null,
      puzzle,
      solution,
      currentState: [...puzzle],
      difficulty,
    });

    // Don't send solution to client
    const { solution: _, ...gameData } = game.toObject();

    res.status(201).json({ success: true, game: gameData });
  } catch (err) {
    next(err);
  }
};

// ─── @GET /api/game/:id ───────────────────────────────────────────────────────
const getGame = async (req, res, next) => {
  try {
    const game = await Game.findById(req.params.id).select('-solution');

    if (!game) return res.status(404).json({ success: false, message: 'Game not found' });

    // Only allow access if it's the owner or no owner (guest game)
    if (game.userId && req.user && game.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, game });
  } catch (err) {
    next(err);
  }
};

// ─── @PUT /api/game/:id/save ──────────────────────────────────────────────────
const saveGame = async (req, res, next) => {
  try {
    const { currentState, notes, timeElapsed, hintsUsed } = req.body;

    const game = await Game.findById(req.params.id);
    if (!game) return res.status(404).json({ success: false, message: 'Game not found' });

    if (game.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Cannot save a completed game' });
    }

    game.currentState = currentState;
    game.notes = notes || game.notes;
    game.timeElapsed = timeElapsed || game.timeElapsed;
    game.hintsUsed = hintsUsed ?? game.hintsUsed;
    game.lastSavedAt = new Date();
    await game.save();

    res.json({ success: true, message: 'Game saved' });
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/game/:id/submit ───────────────────────────────────────────────
const submitGame = async (req, res, next) => {
  try {
    const { currentState, timeElapsed, hintsUsed } = req.body;

    const game = await Game.findById(req.params.id);
    if (!game) return res.status(404).json({ success: false, message: 'Game not found' });

    if (game.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Game already completed or expired' });
    }

    const isCorrect = validateSolution(currentState, game.solution);

    if (!isCorrect) {
      return res.status(400).json({ success: false, message: 'Solution is incorrect. Keep trying!' });
    }

    // Check time limit
    const timeLimit = TIME_LIMITS[game.difficulty];
    const isExpired = timeElapsed > timeLimit;

    const finalScore = isExpired
      ? 0
      : calculateScore(game.difficulty, timeElapsed, hintsUsed, game.solutionRevealed);

    // Update game
    game.status = 'completed';
    game.currentState = currentState;
    game.timeElapsed = timeElapsed;
    game.hintsUsed = hintsUsed;
    game.completedAt = new Date();
    await game.save();

    let scoreDoc = null;

    // Save score only for logged-in verified users
    if (req.user?.isVerified) {
      scoreDoc = await Score.create({
        userId: req.user._id,
        gameId: game._id,
        difficulty: game.difficulty,
        score: finalScore,
        timeElapsed,
        hintsUsed,
        solutionRevealed: game.solutionRevealed,
        isDaily: game.isDaily,
        dailyDate: game.dailyDate,
      });

      // Update user stats
      const user = await User.findById(req.user._id);
      user.stats.gamesPlayed += 1;
      user.stats.gamesWon += 1;

      const bestKey = `stats.bestScores.${game.difficulty}`;
      if (finalScore > (user.stats.bestScores[game.difficulty] || 0)) {
        user.stats.bestScores[game.difficulty] = finalScore;
      }

      await user.save();
    }

    res.json({
      success: true,
      message: isExpired ? 'Correct! But time ran out — no score awarded.' : 'Congratulations! Puzzle solved!',
      score: finalScore,
      timeElapsed,
      scoreId: scoreDoc?._id,
    });
  } catch (err) {
    next(err);
  }
};

// ─── @GET /api/game/:id/solution ──────────────────────────────────────────────
const revealSolution = async (req, res, next) => {
  try {
    const game = await Game.findById(req.params.id);
    if (!game) return res.status(404).json({ success: false, message: 'Game not found' });

    if (game.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Game is not active' });
    }

    game.solutionRevealed = true;
    game.status = 'completed';
    game.completedAt = new Date();
    await game.save();

    res.json({
      success: true,
      message: 'Solution revealed. No score will be awarded.',
      solution: game.solution,
    });
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/game/:id/hint ─────────────────────────────────────────────────
const getHint = async (req, res, next) => {
  try {
    const game = await Game.findById(req.params.id);
    if (!game) return res.status(404).json({ success: false, message: 'Game not found' });

    if (game.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Game is not active' });
    }

    if (game.hintsUsed >= 3) {
      return res.status(400).json({ success: false, message: 'No hints remaining (max 3 used)' });
    }

    // Find an empty or wrong cell to hint
    const { currentState } = req.body;
    const wrongCells = [];
    for (let i = 0; i < 81; i++) {
      if (!currentState[i] || currentState[i] !== game.solution[i]) {
        wrongCells.push(i);
      }
    }

    if (wrongCells.length === 0) {
      return res.status(400).json({ success: false, message: 'Board is already correct!' });
    }

    const hintIndex = wrongCells[Math.floor(Math.random() * wrongCells.length)];
    game.hintsUsed += 1;
    await game.save();

    res.json({
      success: true,
      hint: { index: hintIndex, value: game.solution[hintIndex] },
      hintsUsed: game.hintsUsed,
      hintsRemaining: 3 - game.hintsUsed,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { newGame, getGame, saveGame, submitGame, revealSolution, getHint };
