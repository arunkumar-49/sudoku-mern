const Score = require('../models/Score');
const Game = require('../models/Game');
const User = require('../models/User');

// ─── @GET /api/scores/leaderboard ────────────────────────────────────────────
const getLeaderboard = async (req, res, next) => {
  try {
    const { difficulty = 'all', period = 'alltime', page = 1 } = req.query;
    const limit = 50;
    const skip = (parseInt(page) - 1) * limit;

    const query = { isDaily: false };

    if (difficulty !== 'all') {
      if (!['easy', 'medium', 'hard', 'expert'].includes(difficulty)) {
        return res.status(400).json({ success: false, message: 'Invalid difficulty' });
      }
      query.difficulty = difficulty;
    }

    // Period filter
    if (period === 'today') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      query.createdAt = { $gte: today };
    } else if (period === 'weekly') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      query.createdAt = { $gte: weekAgo };
    }

    const scores = await Score.find(query)
      .sort({ score: -1, timeElapsed: 1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name avatar');

    const total = await Score.countDocuments(query);

    const leaderboard = scores.map((s, i) => ({
      rank: skip + i + 1,
      userId: s.userId?._id,
      username: s.userId?.name || 'Anonymous',
      avatar: s.userId?.avatar || '',
      score: s.score,
      difficulty: s.difficulty,
      timeElapsed: s.timeElapsed,
      hintsUsed: s.hintsUsed,
      date: s.createdAt,
    }));

    res.json({ success: true, leaderboard, total, page: parseInt(page), totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

// ─── @GET /api/scores/me ─────────────────────────────────────────────────────
const getMyScores = async (req, res, next) => {
  try {
    const scores = await Score.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('gameId', 'difficulty timeElapsed');

    res.json({ success: true, scores });
  } catch (err) {
    next(err);
  }
};

// ─── @GET /api/scores/me/stats ────────────────────────────────────────────────
const getMyStats = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    const [totalGames, wonGames] = await Promise.all([
      Game.countDocuments({ userId: req.user._id }),
      Game.countDocuments({ userId: req.user._id, status: 'completed' }),
    ]);

    const bestByDifficulty = await Score.aggregate([
      { $match: { userId: req.user._id, isDaily: false } },
      { $group: { _id: '$difficulty', bestScore: { $max: '$score' }, bestTime: { $min: '$timeElapsed' } } },
    ]);

    const avgTime = await Score.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: null, avgTime: { $avg: '$timeElapsed' } } },
    ]);

    res.json({
      success: true,
      stats: {
        gamesPlayed: totalGames,
        gamesWon: wonGames,
        winRate: totalGames ? Math.round((wonGames / totalGames) * 100) : 0,
        avgTime: Math.round(avgTime[0]?.avgTime || 0),
        dailyStreak: user.stats.dailyStreak,
        bestScores: user.stats.bestScores,
        bestByDifficulty,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── @GET /api/scores/me/rank ─────────────────────────────────────────────────
const getMyRank = async (req, res, next) => {
  try {
    const { difficulty = 'all' } = req.query;
    const query = { isDaily: false };
    if (difficulty !== 'all') query.difficulty = difficulty;

    // Get user's best score
    const userBest = await Score.findOne({ userId: req.user._id, ...query }).sort({ score: -1 });
    if (!userBest) return res.json({ success: true, rank: null, message: 'No scores yet' });

    // Count users with higher score
    const rank = await Score.countDocuments({ ...query, score: { $gt: userBest.score } });

    res.json({ success: true, rank: rank + 1, bestScore: userBest.score });
  } catch (err) {
    next(err);
  }
};

module.exports = { getLeaderboard, getMyScores, getMyStats, getMyRank };
