# @games/prime-pop

Tap number tiles whose sum is a prime, then press **Pop**. New rows keep rising from the bottom;
if a tile reaches the top row when the next row arrives, the run ends.

## Rules
- Select up to 6 tiles (any tiles, they need not touch). The badge shows the sum and, if it is not prime, the nearest primes.
- A prime sum scores `prime x tiles x tier multiplier` (7 or less x1, to 19 x1.5, to 31 x2, to 47 x3, above x5), raised 25% per combo step.
- Pop again within 4.5 s to keep the combo going. A wrong sum breaks the combo and shortens the time to the next row.
- Popping 4+ tiles or a prime of 23+ pushes the next row back by 1.5 s.
- Hint selects the best prime group (2 to start, +1 every 8 primes, max 3); a hinted pop scores half.
- Classic speeds up as you score. Blitz is 60 seconds. Daily deals the same rows for everyone that day.

## Code map
`src/logic` is pure and immutable: `primes`, `board`, `game` (select, pop, tick, hint), `hint` (solver), `persistence`.
Row *n* is dealt from `rng.fork('row-n')`, so a resumed run continues with exactly the same rows.
`src/view`: `layout` (safe-area aware), `stage` (animation via `TweenRunner`), `draw`, `hud`, `renderer`.

## Scripts
`pnpm typecheck`, `pnpm test`
