# rn-games

[![npm](https://img.shields.io/npm/v/@asaddevworld/games)](https://www.npmjs.com/package/@asaddevworld/games)

Two small games for React Native. **Sudoku**: a generator that guarantees a unique solution at three difficulties, notes mode, conflict highlighting, undo, hints, a timer with best times, and a Skia confetti burst on completion. **Snake**: a 20 by 20 board drawn with Skia, swipe or buttons to turn, speed that rises every five apples, a head with eyes that face the way it moves, a shake on death, and a best score. The game logic is pure TypeScript and exported on its own, so you can use the Sudoku generator and solver without the UI.



<a href="https://github.com/asadDevWorld/rn-games/blob/main/docs/demo.mp4"><img src="https://raw.githubusercontent.com/asadDevWorld/rn-games/main/docs/demo.gif" width="300" alt="rn-games demo" /></a>



_Demo recorded on the iOS Simulator from the example app, shown at 2x speed. Full video: [docs/demo.mp4](docs/demo.mp4)._

## Install

```bash
npm install @asaddevworld/games @shopify/react-native-skia react-native-reanimated react-native-worklets react-native-gesture-handler
```

With Expo:

```bash
npx expo install @asaddevworld/games @shopify/react-native-skia react-native-reanimated react-native-worklets react-native-gesture-handler
```

Requires React Native 0.76 or newer, React Native Skia 2, Reanimated 4, and Gesture Handler 3. Follow their installation guides once (Babel plugin for Worklets, `GestureHandlerRootView` at the root).

## Setup

Snake reads swipes, so wrap the app once in `GestureHandlerRootView`:

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Root />
    </GestureHandlerRootView>
  );
}
```

## Usage

Both games are dark-themed components that size themselves to the screen width (up to 400 points). Best times, best scores and haptics stay in your app: pass the saved values in, save what the callbacks give you, and map haptic events to whatever engine you use.

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Sudoku, Snake } from '@asaddevworld/games';

<Sudoku
  initialDifficulty="Medium"
  bestTimes={bestTimes}
  onComplete={({ difficulty, best, solvedByHint }) => {
    if (!solvedByHint && best !== undefined) {
      const out = { ...bestTimes, [difficulty]: best };
      setBestTimes(out);
      AsyncStorage.setItem('sudoku.best', JSON.stringify(out));
    }
  }}
  haptics={(event) => {
    if (event === 'error') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } else if (event === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.selectionAsync();
    }
  }}
/>

<Snake
  bestScore={bestScore}
  onGameOver={({ best }) => {
    setBestScore(best);
    AsyncStorage.setItem('snake.best', String(best));
  }}
  haptics={(event) =>
    event === 'eat'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
      : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
  }
/>
```

Without `bestTimes` or `bestScore` the components keep the best in memory for the session.

Use the Sudoku logic on its own, for example to build your own board or check puzzles on a server:

```ts
import { generateSudoku, solveSudoku, countSudokuSolutions } from '@asaddevworld/games';

const { puzzle, solution } = generateSudoku('Hard'); // 81 numbers each, 0 = empty
countSudokuSolutions(puzzle); // 1
solveSudoku(puzzle); // equals solution
```

Or drive Snake from your own renderer:

```ts
import { createSnakeGame, turnSnake, stepSnake, snakeInterval } from '@asaddevworld/games';

let game = createSnakeGame();
game = turnSnake(game, 'up');
game = stepSnake(game); // move, eat, grow or die
setTimeout(tick, snakeInterval(game.score));
```

## API

### `<Sudoku />`

| prop | type | default | description |
|---|---|---|---|
| `initialDifficulty` | `'Easy' \| 'Medium' \| 'Hard'` | `'Easy'` | Difficulty of the first puzzle. The chips switch it later. |
| `bestTimes` | `Partial<Record<SudokuDifficulty, number>>` | in memory | Best times in seconds, shown on the solved card. |
| `onComplete` | `(result: SudokuResult) => void` | | Called once when the grid is solved. `result` has `difficulty`, `seconds`, `mistakes`, `best` (the new best for that difficulty) and `solvedByHint` (true when Hint filled the last cell; such a game does not set a best). |
| `haptics` | `(event: 'select' \| 'error' \| 'success') => void` | | `select` when a digit or erase lands, `error` for a wrong digit, `success` when solved. |

### `<Snake />`

| prop | type | default | description |
|---|---|---|---|
| `bestScore` | `number` | in memory | Best score shown above the board. |
| `onGameOver` | `(result: { score: number; best: number }) => void` | | Called once when the snake dies, with the final score and the new best. |
| `haptics` | `(event: 'eat' \| 'die') => void` | | `eat` for each apple, `die` when the snake crashes. |

A new Snake game waits on a "Ready" card until the first swipe or arrow press.

### Sudoku logic

A grid is an array of 81 numbers, row by row, with `0` for an empty cell.

| export | signature | description |
|---|---|---|
| `generateSudoku` | `(difficulty) => { puzzle, solution }` | Random solved grid, then clues removed while the puzzle keeps exactly one solution. Targets 38, 30 and 24 clues (`SUDOKU_CLUES`). |
| `solveSudoku` | `(grid) => SudokuGrid \| null` | First solution by backtracking, or `null` if there is none or the givens conflict. |
| `countSudokuSolutions` | `(grid, limit = 2) => number` | Number of solutions, stopping at `limit`. `1` means unique. |
| `isValidPlacement` | `(grid, index, value) => boolean` | Whether `value` at `index` repeats in its row, column or box. |
| `isSudokuSolved` | `(grid) => boolean` | Every cell filled with 1 to 9 and no conflicts. |
| `isSudokuComplete` | `(grid, solution) => boolean` | Grid equals the solution. |
| `sudokuConflicts` | `(grid) => Set<number>` | Indexes of cells that repeat a digit. |
| `sudokuPeers` | `(index) => Set<number>` | The cell's row, column and box, itself included. |
| `formatTime` | `(seconds) => string` | `m:ss`. |

### Snake logic

The board is `SNAKE_BOARD_SIZE` (20) cells per side. `SnakeState` has `body` (head first), `dir`, `nextDir`, `apple`, `score`, `alive` and `ticks`.

| export | signature | description |
|---|---|---|
| `createSnakeGame` | `() => SnakeState` | Three cells in the middle, heading right, with an apple. |
| `turnSnake` | `(state, dir) => SnakeState` | Queue a turn for the next step. Reversing is ignored. |
| `stepSnake` | `(state) => SnakeState` | One tick: move, eat and grow, or die on a wall or the body. |
| `snakeNextHead` | `(head, dir) => SnakePoint` | The cell one step ahead. |
| `snakeHitsWall` | `(point) => boolean` | Outside the board. |
| `snakeHitsSelf` | `(body, point) => boolean` | On the body, not counting the tail that moves away. |
| `spawnApple` | `(body) => SnakePoint` | Random free cell. |
| `snakeInterval` | `(score) => number` | Tick in ms: 150 at the start, 12 faster every five apples, never under 70. |

## Run the example

```bash
yarn
yarn example ios
```

The example is the original showcase app: two tabs, Sudoku and Snake, with best times and scores saved in AsyncStorage and haptics from expo-haptics.

## How it works

- `src/sudoku/logic.ts` fills a solved grid by backtracking with a shuffled digit order, then removes clues while a counting solver confirms the puzzle still has exactly one solution.
- `src/sudoku/Sudoku.tsx` keeps the grid, notes and history in React state; cells pop when a digit lands; conflicts are recomputed per change.
- `src/snake/logic.ts` is a pure step function over the board state, so the game loop is one timeout whose delay comes from the score.
- `src/snake/Snake.tsx` draws the body as a single rounded stroke path and places the eyes by direction.

## Credits

Inspired by the Sudoku and Snake demos by Enzo Mangano at reactiive.io. Implemented from scratch for this package.

## License

MIT © Asad Ali
