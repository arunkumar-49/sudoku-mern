// ─── Sudoku Engine ────────────────────────────────────────────────────────────
// Generates valid Sudoku puzzles and validates solutions

/**
 * Check if placing num at board[row][col] is valid
 */
const isValid = (board, row, col, num) => {
  // Check row
  for (let c = 0; c < 9; c++) {
    if (board[row][c] === num) return false;
  }
  // Check column
  for (let r = 0; r < 9; r++) {
    if (board[r][col] === num) return false;
  }
  // Check 3x3 box
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let r = startRow; r < startRow + 3; r++) {
    for (let c = startCol; c < startCol + 3; c++) {
      if (board[r][c] === num) return false;
    }
  }
  return true;
};

/**
 * Solve the board using backtracking (fills board in-place)
 */
const solveSudoku = (board) => {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        // Shuffle numbers for randomness
        const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        for (const num of nums) {
          if (isValid(board, row, col, num)) {
            board[row][col] = num;
            if (solveSudoku(board)) return true;
            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
};

/**
 * Count the number of solutions (stop at 2)
 */
const countSolutions = (board, count = { val: 0 }) => {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        for (let num = 1; num <= 9; num++) {
          if (isValid(board, row, col, num)) {
            board[row][col] = num;
            countSolutions(board, count);
            board[row][col] = 0;
            if (count.val > 1) return count;
          }
        }
        return count;
      }
    }
  }
  count.val++;
  return count;
};

const shuffle = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const DIFFICULTY_CONFIG = {
  easy:   { min: 30, max: 35 },
  medium: { min: 40, max: 45 },
  hard:   { min: 50, max: 54 },
  expert: { min: 55, max: 58 },
};

/**
 * Generate a new Sudoku puzzle
 * Returns { puzzle: number[], solution: number[] } as flat 81-element arrays
 */
const generatePuzzle = (difficulty = 'medium') => {
  // Create empty 9x9 board
  const board = Array.from({ length: 9 }, () => Array(9).fill(0));

  // Fill diagonal 3x3 boxes first (they don't interfere)
  for (let box = 0; box < 3; box++) {
    const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    let i = 0;
    for (let r = box * 3; r < box * 3 + 3; r++) {
      for (let c = box * 3; c < box * 3 + 3; c++) {
        board[r][c] = nums[i++];
      }
    }
  }

  // Solve the rest
  solveSudoku(board);

  // Flatten to 81-element array (solution)
  const solution = board.flat();

  // Remove cells to create puzzle
  const config = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.medium;
  const cellsToRemove =
    config.min + Math.floor(Math.random() * (config.max - config.min + 1));

  const puzzle = [...solution];
  const positions = shuffle([...Array(81).keys()]);

  let removed = 0;
  for (const pos of positions) {
    if (removed >= cellsToRemove) break;

    const backup = puzzle[pos];
    puzzle[pos] = 0;

    // Reconstruct board from puzzle to check uniqueness
    const testBoard = Array.from({ length: 9 }, (_, r) =>
      puzzle.slice(r * 9, r * 9 + 9)
    );

    const count = countSolutions(testBoard, { val: 0 });
    if (count.val === 1) {
      removed++;
    } else {
      puzzle[pos] = backup; // Restore if multiple solutions
    }
  }

  return { puzzle, solution };
};

/**
 * Validate a submitted solution against the correct solution
 */
const validateSolution = (submitted, solution) => {
  if (!submitted || submitted.length !== 81) return false;
  return submitted.every((val, i) => val === solution[i]);
};

/**
 * Calculate score based on game result
 */
const calculateScore = (difficulty, timeElapsed, hintsUsed, solutionRevealed) => {
  if (solutionRevealed) return 0;

  const baseScores = { easy: 1000, medium: 1500, hard: 2000, expert: 3000 };
  const base = baseScores[difficulty] || 1000;

  const timePenalty = Math.floor(timeElapsed * 0.5);
  const hintPenalty = hintsUsed * 50;

  return Math.max(0, base - timePenalty - hintPenalty);
};

module.exports = { generatePuzzle, validateSolution, calculateScore };
