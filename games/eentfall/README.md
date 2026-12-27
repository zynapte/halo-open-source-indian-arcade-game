# @games/eentfall

Eentfall: a falling-block puzzle for Nukkad Arcade. The package id stays `tetris` so saves and leaderboards are kept.

## Modes
- **Marathon**: 15 levels, win at 150 lines.
- **Sprint**: clear 40 lines. Score is time-based (`100000 - centiseconds`, faster is higher); a failed run scores `lines x 100`.
- **Daily**: same seeded 7-bag for everyone that day, endless.

## Rules implemented
SRS rotation with full wall-kick tables, 7-bag randomizer with 5-piece preview, hold, ghost piece,
lock delay (500 ms, max 15 move resets), soft drop (hold the button), hard drop, T-spin and T-spin mini
detection, back-to-back, combos, perfect clears, lock-out and block-out game over.

## Controls
- Touch: tap rotates, drag moves (and slow downward drag soft-drops), flick down hard-drops, flick up holds, plus the on-screen pad (hold left/right/down to auto-repeat).
- Keyboard: arrows or WASD move, Up/X rotate right, Z rotate left, Space hard drop, C or Shift hold.

## Layout
`src/logic` is pure (no DOM): pieces, SRS, board, T-spin, scoring, lock clock, state, persistence.
`src/view` paints a canvas and builds the DOM control pad. `src/controller.ts` handles auto-repeat.

## Scripts
- `pnpm typecheck`, `pnpm test`
