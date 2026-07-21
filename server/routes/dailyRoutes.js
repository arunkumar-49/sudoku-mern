const express = require('express');
const router = express.Router();
const { getToday, startDailyGame, submitDaily, getDailyLeaderboard } = require('../controllers/dailyController');
const { softProtect } = require('../middleware/authMiddleware');

router.get('/today', softProtect, getToday);
router.post('/start', softProtect, startDailyGame);
router.post('/submit', softProtect, submitDaily);
router.get('/leaderboard', getDailyLeaderboard);

module.exports = router;
