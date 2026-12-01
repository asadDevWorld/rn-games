// Components
export { Sudoku } from './sudoku/Sudoku';
export type {
  SudokuProps,
  SudokuResult,
  SudokuHapticEvent,
} from './sudoku/Sudoku';
export { Snake } from './snake/Snake';
export type { SnakeProps, SnakeResult, SnakeHapticEvent } from './snake/Snake';

// Sudoku logic, usable without the component
export {
  generate as generateSudoku,
  solve as solveSudoku,
  countSolutions as countSudokuSolutions,
  isValid as isValidPlacement,
  isSolved as isSudokuSolved,
  isComplete as isSudokuComplete,
  conflicts as sudokuConflicts,
  peers as sudokuPeers,
  CLUES as SUDOKU_CLUES,
  formatTime,
} from './sudoku/logic';
export type {
  Grid as SudokuGrid,
  Difficulty as SudokuDifficulty,
} from './sudoku/logic';

// Snake logic, usable without the component
export {
  initial as createSnakeGame,
  step as stepSnake,
  turn as turnSnake,
  nextHead as snakeNextHead,
  hitsWall as snakeHitsWall,
  hitsSelf as snakeHitsSelf,
  spawnApple,
  intervalFor as snakeInterval,
  SIZE as SNAKE_BOARD_SIZE,
} from './snake/logic';
export type {
  SnakeState,
  Dir as SnakeDirection,
  Point as SnakePoint,
} from './snake/logic';
