# Games

Two small games for React Native, built as a showcase. **Sudoku**: a generator that guarantees a unique solution at three difficulties, notes mode, conflict highlighting, undo, hints, a timer with best times, and a Skia confetti burst on completion. **Snake**: a 20 by 20 board drawn with Skia, swipe or buttons to turn, speed that rises every five apples, a head with eyes that face the way it moves, a shake on death, and a persisted best score.



https://github.com/user-attachments/assets/c069c91c-26df-4327-a237-c36cf90f3151



_Demo recorded on the iOS Simulator: [docs/demo.mp4](docs/demo.mp4)._

## Run it

```bash
npm install
npx expo start
```

Expo SDK 58, React Native 0.88, React Native Skia 2, Reanimated 4, Gesture Handler 3, AsyncStorage.

## How it works

- `src/sudoku/logic.ts` fills a solved grid by backtracking with a shuffled digit order, then removes clues while a counting solver confirms the puzzle still has exactly one solution.
- `src/sudoku/Sudoku.tsx` keeps the grid, notes and history in React state; cells pop when a digit lands; conflicts are recomputed per change.
- `src/snake/logic.ts` is a pure step function over the board state, so the game loop is one timeout whose delay comes from the score.
- `src/snake/Snake.tsx` draws the body as a single rounded stroke path and places the eyes by direction.

## Credits

Inspired by the Sudoku and Snake demos by Enzo Mangano at reactiive.io. Implemented from scratch for this app.

## License

MIT © Asad Ali
