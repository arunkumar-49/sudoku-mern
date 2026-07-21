const DailyPuzzle = require('../models/DailyPuzzle');
const Game = require('../models/Game');
const Score = require('../models/Score');
const User = require('../models/User');
const { validateSolution, calculateScore } = require('../utils/sudokuEngine');
const { getTodayDate } = require('../utils/dailyScheduler');

// ─── @GET /api/daily/today ────────────────────────────────────────────────────
const getToday = async (req, res, next) => {
  try {
    const today = getTodayDate();
    const daily = await DailyPuzzle.findOne({ date: today }).select('-solution');

    if (!daily) {
      return res.status(404).json({ success: false, message: 'Daily puzzle not ready yet' });
    }

    // Check if logged-in user already attempted it
    let alreadyPlayed = false;
    let existingGameId = null;

    if (req.user) {
      const existingGame = await Game.findOne({
        userId: req.user._id,
        isDaily: true,
        dailyDate: today,
      }).select('_id status');

      if (existingGame) {
        alreadyPlayed = existingGame.status === 'completed';
        existingGameId = existingGame._id;
      }
    }

    // Calculate time until next puzzle (midnight UTC)
    const now = new Date();
    const nextMidnight = new Date(now);
    nextMidnight.setUTCHours(24, 0, 0, 0);
    const secondsUntilNext = Math.floor((nextMidnight - now) / 1000);

    res.json({
      success: true,
      daily: { _id: daily._id, date: daily.date, puzzle: daily.puzzle, difficulty: daily.difficulty, participantCount: daily.participantCount },
      alreadyPlayed,
      existingGameId,
      secondsUntilNext,
    });
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/daily/start ───────────────────────────────────────────────────
const startDailyGame = async (req, res, next) => {
  try {
    const today = getTodayDate();
    const daily = await DailyPuzzle.findOne({ date: today });

    if (!daily) {
      return res.status(404).json({ success: false, message: 'Daily puzzle not available' });
    }

    // Prevent re-attempts for logged-in users
    if (req.user) {
      const existing = await Game.findOne({
        userId: req.user._id,
        isDaily: true,
        dailyDate: today,
      });

      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'You already played today\'s challenge!',
          gameId: existing._id,
        });
      }
    }

    const game = await Game.create({
      userId: req.user?._id || null,
      puzzle: daily.puzzle,
      solution: daily.solution,
      currentState: [...daily.puzzle],
      difficulty: daily.difficulty,
      isDaily: true,
      dailyDate: today,
    });

    // Increment participant count
    await DailyPuzzle.findByIdAndUpdate(daily._id, { $inc: { participantCount: 1 } });

    const { solution: _, ...gameData } = game.toObject();
    res.status(201).json({ success: true, game: gameData });
  } catch (err) {
    next(err);
  }
};

// ─── @POST /api/daily/submit ──────────────────────────────────────────────────
const submitDaily = async (req, res, next) => {
  try {
    const { gameId, currentState, timeElapsed, hintsUsed } = req.body;

    const game = await Game.findById(gameId);
    if (!game || !game.isDaily) {
      return res.status(404).json({ success: false, message: 'Daily game not found' });
    }

    if (game.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Game already completed' });
    }

    const isCorrect = validateSolution(currentState, game.solution);
    if (!isCorrect) {
      return res.status(400).json({ success: false, message: 'Incorrect solution. Keep trying!' });
    }

    const finalScore = calculateScore(game.difficulty, timeElapsed, hintsUsed, game.solutionRevealed);

    game.status = 'completed';
    game.timeElapsed = timeElapsed;
    game.hintsUsed = hintsUsed;
    game.completedAt = new Date();
    await game.save();

    let scoreDoc = null;
    if (req.user?.isVerified) {
      scoreDoc = await Score.create({
        userId: req.user._id,
        gameId: game._id,
        difficulty: game.difficulty,
        score: finalScore,
        timeElapsed,
        hintsUsed,
        solutionRevealed: game.solutionRevealed,
        isDaily: true,
        dailyDate: game.dailyDate,
      });

      // Update daily streak
      const user = await User.findById(req.user._id);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (user.stats.lastDailyDate === yesterdayStr) {
        user.stats.dailyStreak += 1;
      } else if (user.stats.lastDailyDate !== getTodayDate()) {
        user.stats.dailyStreak = 1;
      }

      user.stats.lastDailyDate = getTodayDate();
      user.stats.gamesPlayed += 1;
      user.stats.gamesWon += 1;
      await user.save();
    }

    res.json({
      success: true,
      message: '🎉 Daily challenge completed!',
      score: finalScore,
      scoreId: scoreDoc?._id,
    });
  } catch (err) {
    next(err);
  }
};

// ─── @GET /api/daily/leaderboard ─────────────────────────────────────────────
const getDailyLeaderboard = async (req, res, next) => {
  try {
    const { date } = req.query;
    const targetDate = date || getTodayDate();

    const scores = await Score.find({ isDaily: true, dailyDate: targetDate })
      .sort({ score: -1, timeElapsed: 1 })
      .limit(50)
      .populate('userId', 'name avatar');

    const leaderboard = scores.map((s, i) => ({
      rank: i + 1,
      username: s.userId?.name || 'Anonymous',
      avatar: s.userId?.avatar || '',
      score: s.score,
      timeElapsed: s.timeElapsed,
      hintsUsed: s.hintsUsed,
      date: s.createdAt,
    }));

    res.json({ success: true, date: targetDate, leaderboard });
  } catch (err) {
    next(err);
  }
};

module.exports = { getToday, startDailyGame, submitDaily, getDailyLeaderboard };
