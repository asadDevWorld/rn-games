export type Grid = number[]; // 81 cells, 0 for empty
export type Difficulty = 'Easy' | 'Medium' | 'Hard';

/** Target number of given cells per difficulty. */
export const CLUES: Record<Difficulty, number> = {
  Easy: 38,
  Medium: 30,
  Hard: 24,
};

function shuffle<T>(list: T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function isValid(grid: Grid, index: number, value: number): boolean {
  const r = Math.floor(index / 9);
  const c = index % 9;
  for (let i = 0; i < 9; i++) {
    if (grid[r * 9 + i] === value && r * 9 + i !== index) {
      return false;
    }
    if (grid[i * 9 + c] === value && i * 9 + c !== index) {
      return false;
    }
  }
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const k = (br + i) * 9 + bc + j;
      if (grid[k] === value && k !== index) {
        return false;
      }
    }
  }
  return true;
}

function fill(grid: Grid, index = 0): boolean {
  if (index === 81) {
    return true;
  }
  if (grid[index] !== 0) {
    return fill(grid, index + 1);
  }
  for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (isValid(grid, index, v)) {
      grid[index] = v;
      if (fill(grid, index + 1)) {
        return true;
      }
      grid[index] = 0;
    }
  }
  return false;
}

/** Counts solutions up to `limit`, filling `grid` in place and restoring it. */
function count(grid: Grid, limit: number): number {
  const empty = grid.indexOf(0);
  if (empty === -1) {
    return 1;
  }
  let found = 0;
  for (let v = 1; v <= 9 && found < limit; v++) {
    if (isValid(grid, empty, v)) {
      grid[empty] = v;
      found += count(grid, limit - found);
      grid[empty] = 0;
    }
  }
  return found;
}

/** Counts the solutions of a puzzle, stopping at `limit` (2 is enough to test uniqueness). */
export function countSolutions(grid: Grid, limit = 2): number {
  if (grid.length !== 81 || conflicts(grid).size > 0) {
    return 0;
  }
  return count(grid.slice(), limit);
}

/** Solves a puzzle by backtracking. Returns the first solution found, or null if there is none. */
export function solve(grid: Grid): Grid | null {
  if (grid.length !== 81 || conflicts(grid).size > 0) {
    return null;
  }
  const out = grid.slice();
  const search = (): boolean => {
    const empty = out.indexOf(0);
    if (empty === -1) {
      return true;
    }
    for (let v = 1; v <= 9; v++) {
      if (isValid(out, empty, v)) {
        out[empty] = v;
        if (search()) {
          return true;
        }
        out[empty] = 0;
      }
    }
    return false;
  };
  return search() ? out : null;
}

/** True when every cell holds 1 to 9 and no row, column or box repeats a digit. */
export function isSolved(grid: Grid): boolean {
  return (
    grid.length === 81 &&
    grid.every((v) => v >= 1 && v <= 9) &&
    conflicts(grid).size === 0
  );
}

/** Builds a random solved grid, then removes clues while the puzzle keeps exactly one solution. */
export function generate(difficulty: Difficulty): {
  puzzle: Grid;
  solution: Grid;
} {
  const solution: Grid = Array(81).fill(0);
  fill(solution);
  const puzzle = solution.slice();
  const order = shuffle(Array.from({ length: 81 }, (_, i) => i));
  let clues = 81;
  for (const i of order) {
    if (clues <= CLUES[difficulty]) {
      break;
    }
    const keep = puzzle[i]!;
    puzzle[i] = 0;
    if (count(puzzle.slice(), 2) !== 1) {
      puzzle[i] = keep;
    } else {
      clues -= 1;
    }
  }
  return { puzzle, solution };
}

export function conflicts(grid: Grid): Set<number> {
  const bad = new Set<number>();
  for (let i = 0; i < 81; i++) {
    const v = grid[i];
    if (v && !isValid(grid, i, v)) {
      bad.add(i);
    }
  }
  return bad;
}

export function isComplete(grid: Grid, solution: Grid): boolean {
  return grid.every((v, i) => v === solution[i]);
}

export function peers(index: number): Set<number> {
  const r = Math.floor(index / 9);
  const c = index % 9;
  const set = new Set<number>();
  for (let i = 0; i < 9; i++) {
    set.add(r * 9 + i);
    set.add(i * 9 + c);
  }
  const br = Math.floor(r / 3) * 3;
  const bc = Math.floor(c / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      set.add((br + i) * 9 + bc + j);
    }
  }
  return set;
}

export function formatTime(s: number): string {
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}
