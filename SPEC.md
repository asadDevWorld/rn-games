# games: behaviour spec

Written from the behaviour of two earlier demos (an animated Sudoku and a Snake game) and from what a
small games showcase needs. Built from this document, with the game logic written from scratch.

## Sudoku

Generator: fill a solved grid by backtracking with a shuffled digit order, then remove cells to a target
count by difficulty (Easy 38 clues, Medium 30, Hard 24) while keeping a unique solution (checked by a
counting solver that stops at 2).
Play: tap a cell to select; a number pad fills it; notes mode writes small candidates; same-digit cells
highlight; conflicts turn red; a mistake counter; undo; a timer; hint fills one correct cell. Completing
the grid plays a confetti burst (Skia particles) and shows the time; best times per difficulty persist.
Animations: selected cell ring springs; filled digits pop in; row and column glow on entry.

## Snake

A 20 x 20 board drawn with Skia; the snake moves on a fixed tick (150 ms at start, faster every 5
apples); swipe to turn (no reversing); walls kill; apple spawns on a free cell; score and best score
persist; a pause button; the snake's head has eyes that face the direction; the body is drawn as a
smooth path with rounded joints; eating an apple pulses the score and fires a haptic; death shakes the
board and shows a restart card.

## Shell

Two tabs: Sudoku, Snake. Dark theme. Haptics on actions.

## Not in scope

Online leaderboards, multiplayer.
