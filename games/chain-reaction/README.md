# @games/chain-reaction

Tap one orb. Every orb that pops shocks its neighbours: a neighbour pops too when their numbers add up
to the level's target, or when one is a multiple of the other (a 1 links only by sum). Each link in the
chain raises the score multiplier (wave 1 = x1, wave 2 = x2, ...), and orbs score `value x multiplier`.

You get **three taps per level** and orbs fall after every tap, so the first tap should set up the next.
Reach the level goal (a share of the best plan the solver found, rising each level) to continue.
Clearing the whole board adds a bonus; unused taps add another.

## Stars and hints
Each cleared level earns 1 to 3 stars: 1 for the goal, 2 at 70% of par, 3 at 92% of par (par = best plan found). The Hint button points at the best next tap, once per level, and caps that level at 2 stars.

## Modes
- **Classic**: new random boards every run.
- **Daily**: seed `chain-reaction:YYYY-MM-DD`, identical boards for everyone that day. Level N depends only on the seed.

## Build on it
- `src/logic` is pure and uses `Grid` from `@halo/game-utils`: `rules.ts` (link rule), `chain.ts` (waves, gravity, `resolveTap`),
  `solver.ts` (best plan), `level.ts` (board + goal generation), `game.ts` (run state machine), `persistence.ts`.
- `src/view/stage.ts` animates with `TweenRunner` from `@halo/game-utils` (staggered waves, falls, rings, floating text).
- To change the rules, edit `linked()`; to change difficulty, edit `CONFIG` (goal ratio, board size, tap count).

## Scripts
`pnpm typecheck`, `pnpm test`
