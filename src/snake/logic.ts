/** Cells per side of the board. */
export const SIZE = 20;
export type Dir = 'up' | 'down' | 'left' | 'right';
export interface Point {
  x: number;
  y: number;
}
export interface SnakeState {
  body: Point[];
  dir: Dir;
  nextDir: Dir;
  apple: Point;
  score: number;
  alive: boolean;
  ticks: number;
}

const OPPOSITE: Record<Dir, Dir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

/** A random free cell for the next apple. */
export function spawnApple(body: Point[]): Point {
  const taken = new Set(body.map((p) => `${p.x},${p.y}`));
  const free: Point[] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (!taken.has(`${x},${y}`)) {
        free.push({ x, y });
      }
    }
  }
  return free[Math.floor(Math.random() * free.length)] ?? { x: 0, y: 0 };
}

/** A three-cell snake in the middle of the board, heading right. */
export function initial(): SnakeState {
  const body = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  return {
    body,
    dir: 'right',
    nextDir: 'right',
    apple: spawnApple(body),
    score: 0,
    alive: true,
    ticks: 0,
  };
}

/** Queues a turn for the next tick. Reversing onto the body is ignored. */
export function turn(state: SnakeState, dir: Dir): SnakeState {
  if (dir === OPPOSITE[state.dir]) {
    return state;
  }
  return { ...state, nextDir: dir };
}

/** The cell one step from `head` in `dir`. */
export function nextHead(head: Point, dir: Dir): Point {
  return {
    x: head.x + (dir === 'right' ? 1 : dir === 'left' ? -1 : 0),
    y: head.y + (dir === 'down' ? 1 : dir === 'up' ? -1 : 0),
  };
}

/** True when `point` is outside the board. */
export function hitsWall(point: Point): boolean {
  return point.x < 0 || point.y < 0 || point.x >= SIZE || point.y >= SIZE;
}

/** True when `point` lands on the body. The tail is skipped because it moves away on the same step. */
export function hitsSelf(body: Point[], point: Point): boolean {
  return body.some(
    (p, i) => i < body.length - 1 && p.x === point.x && p.y === point.y
  );
}

/** Advances the game by one tick: moves, eats, grows, or dies. */
export function step(state: SnakeState): SnakeState {
  if (!state.alive) {
    return state;
  }
  const dir = state.nextDir;
  const next = nextHead(state.body[0]!, dir);
  if (hitsWall(next) || hitsSelf(state.body, next)) {
    return { ...state, alive: false, dir };
  }
  const ate = next.x === state.apple.x && next.y === state.apple.y;
  const body = [next, ...state.body];
  if (!ate) {
    body.pop();
  }
  return {
    ...state,
    body,
    dir,
    apple: ate ? spawnApple(body) : state.apple,
    score: ate ? state.score + 1 : state.score,
    ticks: state.ticks + 1,
  };
}

/** Tick interval in ms, faster every five apples. */
export function intervalFor(score: number): number {
  return Math.max(70, 150 - Math.floor(score / 5) * 12);
}
