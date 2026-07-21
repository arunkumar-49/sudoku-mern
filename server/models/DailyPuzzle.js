const mongoose = require('mongoose');

const DailyPuzzleSchema = new mongoose.Schema(
  {
    date: {
      type: String, // "2026-07-21"
      required: true,
      unique: true,
    },
    puzzle: {
      type: [Number], // 81 cells
      required: true,
    },
    solution: {
      type: [Number],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'expert'],
      default: 'medium',
    },
    participantCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

DailyPuzzleSchema.index({ date: 1 });

module.exports = mongoose.model('DailyPuzzle', DailyPuzzleSchema);
