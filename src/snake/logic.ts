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

const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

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

export function initial(): SnakeState {
  const body = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  return { body, dir: 'right', nextDir: 'right', apple: spawnApple(body), score: 0, alive: true, ticks: 0 };
}

export function turn(state: SnakeState, dir: Dir): SnakeState {
  if (dir === OPPOSITE[state.dir]) {
    return state;
  }
  return { ...state, nextDir: dir };
}

export function step(state: SnakeState): SnakeState {
  if (!state.alive) {
    return state;
  }
  const dir = state.nextDir;
  const head = state.body[0]!;
  const next = { x: head.x + (dir === 'right' ? 1 : dir === 'left' ? -1 : 0), y: head.y + (dir === 'down' ? 1 : dir === 'up' ? -1 : 0) };
  const hitWall = next.x < 0 || next.y < 0 || next.x >= SIZE || next.y >= SIZE;
  const hitSelf = state.body.some((p, i) => i < state.body.length - 1 && p.x === next.x && p.y === next.y);
  if (hitWall || hitSelf) {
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
