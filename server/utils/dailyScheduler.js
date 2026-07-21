const cron = require('node-cron');
const DailyPuzzle = require('../models/DailyPuzzle');
const { generatePuzzle } = require('./sudokuEngine');

const getTodayDate = () => new Date().toISOString().split('T')[0];

/**
 * Generate today's daily puzzle if not already created
 */
const generateDailyPuzzle = async () => {
  const today = getTodayDate();

  const existing = await DailyPuzzle.findOne({ date: today });
  if (existing) {
    console.log(`📅 Daily puzzle for ${today} already exists.`);
    return existing;
  }

  const { puzzle, solution } = generatePuzzle('medium');
  const daily = await DailyPuzzle.create({ date: today, puzzle, solution, difficulty: 'medium' });
  console.log(`✅ Daily puzzle generated for ${today}`);
  return daily;
};

/**
 * Start the cron scheduler — runs at midnight UTC every day
 */
const startDailyScheduler = () => {
  // Run immediately on server start to ensure today's puzzle exists
  generateDailyPuzzle().catch(console.error);

  // Schedule for midnight UTC daily
  cron.schedule('0 0 * * *', async () => {
    console.log('⏰ Midnight UTC — generating new daily puzzle...');
    try {
      await generateDailyPuzzle();
    } catch (err) {
      console.error('❌ Daily puzzle generation failed:', err.message);
    }
  });

  console.log('📅 Daily puzzle scheduler started (midnight UTC)');
};

module.exports = { startDailyScheduler, generateDailyPuzzle, getTodayDate };
