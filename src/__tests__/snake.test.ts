import { describe, expect, it } from '@jest/globals';
import {
  createSnakeGame,
  snakeHitsSelf,
  snakeHitsWall,
  snakeInterval,
  snakeNextHead,
  spawnApple,
  stepSnake,
  turnSnake,
  SNAKE_BOARD_SIZE,
  type SnakePoint,
  type SnakeState,
} from '../index';

describe('snake logic', () => {
  it('starts with a three-cell snake heading right and an apple off the body', () => {
    const s = createSnakeGame();
    expect(s.body).toHaveLength(3);
    expect(s.dir).toBe('right');
    expect(s.alive).toBe(true);
    expect(s.body.some((p) => p.x === s.apple.x && p.y === s.apple.y)).toBe(
      false
    );
  });

  it('moves one cell per step without growing', () => {
    const s: SnakeState = { ...createSnakeGame(), apple: { x: 0, y: 0 } };
    const next = stepSnake(s);
    expect(next.body[0]).toEqual({ x: 11, y: 10 });
    expect(next.body).toHaveLength(3);
    expect(next.ticks).toBe(1);
  });

  it('ignores a reverse turn and applies a side turn on the next step', () => {
    const s: SnakeState = { ...createSnakeGame(), apple: { x: 0, y: 0 } };
    expect(turnSnake(s, 'left')).toBe(s);
    const next = stepSnake(turnSnake(s, 'up'));
    expect(next.body[0]).toEqual({ x: 10, y: 9 });
    expect(next.dir).toBe('up');
  });

  it('grows and scores when it eats', () => {
    const s: SnakeState = { ...createSnakeGame(), apple: { x: 11, y: 10 } };
    const next = stepSnake(s);
    expect(next.score).toBe(1);
    expect(next.body).toHaveLength(4);
    expect(
      next.body.some((p) => p.x === next.apple.x && p.y === next.apple.y)
    ).toBe(false);
  });

  it('dies on the wall', () => {
    const s: SnakeState = {
      ...createSnakeGame(),
      body: [
        { x: SNAKE_BOARD_SIZE - 1, y: 5 },
        { x: SNAKE_BOARD_SIZE - 2, y: 5 },
      ],
      apple: { x: 0, y: 0 },
    };
    const next = stepSnake(s);
    expect(next.alive).toBe(false);
    expect(stepSnake(next)).toBe(next);
  });

  it('dies on its own body but may follow its tail', () => {
    // A 2x2 loop: the head moving onto the tail cell is safe because the tail moves away.
    const loop = [
      { x: 5, y: 5 },
      { x: 6, y: 5 },
      { x: 6, y: 6 },
      { x: 5, y: 6 },
    ];
    expect(snakeHitsSelf(loop, { x: 5, y: 6 })).toBe(false);
    expect(snakeHitsSelf(loop, { x: 6, y: 6 })).toBe(true);
    const s: SnakeState = {
      ...createSnakeGame(),
      body: [...loop, { x: 4, y: 6 }],
      dir: 'left',
      nextDir: 'down',
      apple: { x: 0, y: 0 },
    };
    expect(stepSnake(s).alive).toBe(false);
  });

  it('computes next heads and walls', () => {
    expect(snakeNextHead({ x: 3, y: 3 }, 'left')).toEqual({ x: 2, y: 3 });
    expect(snakeNextHead({ x: 3, y: 3 }, 'down')).toEqual({ x: 3, y: 4 });
    expect(snakeHitsWall({ x: -1, y: 0 })).toBe(true);
    expect(snakeHitsWall({ x: 0, y: SNAKE_BOARD_SIZE })).toBe(true);
    expect(snakeHitsWall({ x: 0, y: 0 })).toBe(false);
  });

  it('spawns apples only on free cells', () => {
    const body: SnakePoint[] = [];
    for (let y = 0; y < SNAKE_BOARD_SIZE; y++) {
      for (let x = 0; x < SNAKE_BOARD_SIZE; x++) {
        if (!(x === 7 && y === 3)) {
          body.push({ x, y });
        }
      }
    }
    expect(spawnApple(body)).toEqual({ x: 7, y: 3 });
  });

  it('speeds up every five apples down to 70 ms', () => {
    expect(snakeInterval(0)).toBe(150);
    expect(snakeInterval(4)).toBe(150);
    expect(snakeInterval(5)).toBe(138);
    expect(snakeInterval(100)).toBe(70);
  });
});
