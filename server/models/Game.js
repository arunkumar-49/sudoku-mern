const mongoose = require('mongoose');

const GameSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null = guest game
    },
    puzzle: {
      type: [Number], // 81 cells, 0 = empty
      required: true,
    },
    solution: {
      type: [Number], // full correct solution
      required: true,
    },
    currentState: {
      type: [Number], // user's current board state
      required: true,
    },
    notes: {
      type: [[Number]], // pencil marks per cell
      default: () => Array(81).fill([]),
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'expert'],
      required: true,
    },
    hintsUsed: {
      type: Number,
      default: 0,
      max: 3,
    },
    solutionRevealed: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'expired', 'abandoned'],
      default: 'active',
    },
    isDaily: {
      type: Boolean,
      default: false,
    },
    dailyDate: {
      type: String, // "2026-07-21"
      default: null,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date,
    timeElapsed: {
      type: Number, // seconds
      default: 0,
    },
    lastSavedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Index for fast user game lookups
GameSchema.index({ userId: 1, status: 1 });
GameSchema.index({ userId: 1, isDaily: 1, dailyDate: 1 });

module.exports = mongoose.model('Game', GameSchema);
