const express = require('express');
const router = express.Router();
const { getLeaderboard, getMyScores, getMyStats, getMyRank } = require('../controllers/scoreController');
const { protect } = require('../middleware/authMiddleware');

router.get('/leaderboard', getLeaderboard);
router.get('/me', protect, getMyScores);
router.get('/me/stats', protect, getMyStats);
router.get('/me/rank', protect, getMyRank);

module.exports = router;
