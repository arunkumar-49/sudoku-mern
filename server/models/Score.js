const mongoose = require('mongoose');

const ScoreSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    gameId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Game',
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'expert'],
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    timeElapsed: {
      type: Number, // seconds
      required: true,
    },
    hintsUsed: {
      type: Number,
      default: 0,
    },
    solutionRevealed: {
      type: Boolean,
      default: false,
    },
    isDaily: {
      type: Boolean,
      default: false,
    },
    dailyDate: {
      type: String, // "2026-07-21"
      default: null,
    },
  },
  { timestamps: true }
);

// Indexes for leaderboard queries
ScoreSchema.index({ difficulty: 1, score: -1 });
ScoreSchema.index({ isDaily: 1, dailyDate: 1, score: -1 });
ScoreSchema.index({ userId: 1, difficulty: 1 });
ScoreSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Score', ScoreSchema);
