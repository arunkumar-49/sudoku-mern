const express = require('express');
const router = express.Router();
const { newGame, getGame, saveGame, submitGame, revealSolution, getHint } = require('../controllers/gameController');
const { protect, softProtect } = require('../middleware/authMiddleware');

router.post('/new', softProtect, newGame);
router.get('/:id', softProtect, getGame);
router.put('/:id/save', softProtect, saveGame);
router.post('/:id/submit', softProtect, submitGame);
router.get('/:id/solution', softProtect, revealSolution);
router.post('/:id/hint', softProtect, getHint);

module.exports = router;
