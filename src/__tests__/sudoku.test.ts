import { describe, expect, it } from '@jest/globals';
import {
  countSudokuSolutions,
  generateSudoku,
  isSudokuSolved,
  isValidPlacement,
  solveSudoku,
  sudokuConflicts,
  sudokuPeers,
  SUDOKU_CLUES,
  formatTime,
  type SudokuDifficulty,
} from '../index';

const DIFFICULTIES: SudokuDifficulty[] = ['Easy', 'Medium', 'Hard'];

describe('generateSudoku', () => {
  it.each(DIFFICULTIES)(
    '%s: valid solution, matching givens, unique solution',
    (difficulty) => {
      for (let run = 0; run < 3; run++) {
        const { puzzle, solution } = generateSudoku(difficulty);
        expect(puzzle).toHaveLength(81);
        expect(isSudokuSolved(solution)).toBe(true);
        puzzle.forEach((v, i) => {
          if (v !== 0) {
            expect(v).toBe(solution[i]);
          }
        });
        const clues = puzzle.filter((v) => v !== 0).length;
        expect(clues).toBeGreaterThanOrEqual(SUDOKU_CLUES[difficulty]);
        expect(sudokuConflicts(puzzle).size).toBe(0);
        expect(countSudokuSolutions(puzzle)).toBe(1);
        expect(solveSudoku(puzzle)).toEqual(solution);
      }
    }
  );

  it('Easy hits its clue target exactly', () => {
    const { puzzle } = generateSudoku('Easy');
    expect(puzzle.filter((v) => v !== 0).length).toBe(SUDOKU_CLUES.Easy);
  });
});

describe('solver and validation', () => {
  it('solves an empty grid and counts many solutions', () => {
    const empty = Array<number>(81).fill(0);
    const solved = solveSudoku(empty);
    expect(solved).not.toBeNull();
    expect(isSudokuSolved(solved!)).toBe(true);
    expect(countSudokuSolutions(empty)).toBe(2);
    expect(empty.every((v) => v === 0)).toBe(true);
  });

  it('rejects grids with conflicting givens', () => {
    const grid = Array<number>(81).fill(0);
    grid[0] = 5;
    grid[1] = 5;
    expect(sudokuConflicts(grid)).toEqual(new Set([0, 1]));
    expect(solveSudoku(grid)).toBeNull();
    expect(countSudokuSolutions(grid)).toBe(0);
    expect(isSudokuSolved(grid)).toBe(false);
  });

  it('checks rows, columns and boxes', () => {
    const grid = Array<number>(81).fill(0);
    grid[0] = 7;
    expect(isValidPlacement(grid, 8, 7)).toBe(false); // same row
    expect(isValidPlacement(grid, 72, 7)).toBe(false); // same column
    expect(isValidPlacement(grid, 20, 7)).toBe(false); // same box
    expect(isValidPlacement(grid, 40, 7)).toBe(true);
  });

  it('lists 21 peers including the cell itself', () => {
    const p = sudokuPeers(40);
    expect(p.size).toBe(21);
    expect(p.has(40)).toBe(true);
    expect(p.has(36)).toBe(true);
    expect(p.has(4)).toBe(true);
    expect(p.has(30)).toBe(true);
  });

  it('formats seconds as m:ss', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(75)).toBe('1:15');
  });
});
