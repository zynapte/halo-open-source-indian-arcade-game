# Run rules: lives modes, level curves, scoring and stars

Status: the shared rules, the mode picker, the Relaxed offer, per-mode leaderboards and coin scaling are built, and every game that
has a lives counter uses them (see the rollout table). Nothing here has been tested on a device. Adaptive difficulty
is implemented in `run-rules.ts` (`adaptiveEase`) but **no game applies it yet**: it is allowed only in Relaxed, and no
game's curve reads it, so Relaxed currently only changes the number of lives.

Not to be confused with `lives.ts`, the per-game bank of runs that refills every 30 minutes. Run rules cover the
lives a player has **inside one run**.

## Decisions

| Question | Decision | Why |
| --- | --- | --- |
| Leaderboards | **Separate boards.** Standard keeps today's board id, Hardcore gets `<id>.hardcore`, Relaxed submits nothing. | Merging with a multiplier makes scores hard to compare, and a new id means no migration for existing scores. |
| Score multiplier | **None.** Scores are always raw. The Hardcore reward is paid in coins and XP (x1.5). | A x2 score on its own board is cosmetic and muddles personal bests. |
| Relaxed | **Gated.** Offered after 3 failed attempts on the same level; once accepted it stays selectable for that game. | Helps stuck players without hollowing out retention and ad revenue. |
| Adaptive difficulty | **Relaxed only.** | Relaxed is already excluded from Daily and leaderboards, so everyone else always plays identical conditions. |
| Icons | Lucide only (`shield` Standard, `flame` Hardcore, `armchair` Relaxed, `star` for stars). No emojis, no hearts, leaves or sparkles. | Project icon rule. |

## Modes

| | Relaxed | Standard | Hardcore |
| --- | --- | --- | --- |
| In-run lives | game's own + 2 (5 for a 3-life game) | the game's own (3) | 1 |
| Coins / XP | x0.5 | x1 | x1.5 |
| Leaderboard | none | game's board | `<id>.hardcore` (local only until a console id exists) |
| Daily challenge | no | yes | yes |
| Ad revive | none | 1 per run | 1 per run |
| Max stars | 1 | 3 | 3 |
| Personal-best bonus | no | yes | yes |
| Adaptive ease | yes | no | no |

- The mode is chosen on the pre-run screen, remembered per game and **locked once the run starts**.
- Every mode still costs 1 life from the bank per run, so Relaxed is not free play.
- Relaxed still advances `CampaignProgress`: getting stuck players moving is the whole point.
- A hinted clear caps at 2 stars in any mode.

## API (`@halo/game-utils`)

- `livesFor(mode, base)`, `MODE_RULES`, `boardIdFor(baseId, mode)`, `modeCoins(mode, coins)`
- Relaxed gate: `initialAttempts`, `recordAttempt`, `shouldOfferRelaxed`, `unlockRelaxed`, `availableModes`
- `adaptiveEase(mode, failsOnLevel)`: 1 unless Relaxed; 0.9 after 2 fails, down to 0.7
- `curveAt({ base, perStep, min, max, waves }, step, ease)`: replaces hand-written `base + perLevel * level`.
  Waves (breather every N steps, boss every M) scale only the ramp and are **off by default**, so migrating a game
  changes no numbers.
- `scorePoints(cfg, { level, streak, puzzleMs, assisted })`: the streak/speed formula `puzzle-run` used, now shared
- `starsFor(value, { two, three, lowerIsBetter }, mode, usedHint)`

## Persistence

`CampaignProgress` keeps its plain-number `key` (next level) untouched, so old saves load unchanged and no migration is
needed. Stars are stored separately under `<key>.stars` as `{ [level]: 1 | 2 | 3 }`, best only. Per-game attempt
state (`AttemptState`) and the chosen mode are saved by the game under its own keys.

## Rollout

1. Done: `run-rules.ts` with tests; waves off by default.
2. Done: `puzzle-run` (Sumfit, Crossmath, Opsmith) scores through `scorePoints`. A golden test
   (`tests/puzzle-run-golden.test.ts`, 600 recorded cases) proves every score is unchanged.
3. Done: shell. Mode picker on the pre-run screen, per-run lock, saved runs carry their mode (`mode~hardcore`),
   boards via `boardIdFor`, coin and XP scaling via `modeCoins`, the snoozed "Switch to Relaxed?" offer.
4. Done: games. Each reads its lives from `livesFor(this.livesMode, <base>)` and declares `manifest.lives`.

| Game | Counter | Modes covered | State |
| --- | --- | --- | --- |
| arrow-escape | lives | levels | done |
| oinkfall | cracks | all | done |
| crossmath, opsmith, sumfit | strikes (`puzzle-run`) | all | done |
| hangman | wrong guesses | all | done |
| quick-min | lives | survival | done |
| brick-breaker | lives (spare paddles) | all | done; golden Standard run committed first |
| prime-ninja | strikes | classic (Blitz has no strikes) | done |
| nukkad-nawab | shop reputation | all | done |
| memory | miss allowance | classic (Blitz is timed) | done; older saves restore with the game's allowance |

Excluded, on purpose (no per-run lives counter, so a mode would be a design change, not a rollout):
carrom, kabaddi, tic-tac-toe, chain-battle, snake-ladder, book-cricket, gilli-danda, kancha (versus or turn-based);
sandbox (developer only); water-sort, sum-shover, letter-lock, 2048, tetris, math-tetris, snake, bounce, chain-reaction,
color-switch-dash, prime-pop, stack-rhythm, sweet-swap, tijori-tycoon, word-drop (a source search found no lives, strikes or
miss counter in them, so there is nothing to scale). Revisit one only with a game-design decision.

## Open items

- Hardcore boards need new ids in Play Console (and Game Center). Until they exist Hardcore is **local-only**: `finishRun`
  (`app/src/game/run-coins.ts`) sends only Standard personal bests online, and Relaxed never submits. Lift that check
  once the console boards are created.
- Canvas HUDs draw icons from Lucide path data with `Path2D` (arrow-escape's shield badge does this). `packages/ui/src/icons.ts`
  has `shield`, `flame` and `star`, but no `armchair` (Relaxed); the mode picker is Svelte and uses Lucide components, so
  add the `armchair` path there only when a canvas HUD needs to show the mode.
- The in-run lives counter is never a heart. Today: shields (arrow-escape), cracks (oinkfall), spare paddles
  (brick-breaker), strike crosses (prime-ninja), reputation dots (nukkad-nawab), plain counts elsewhere.
- Adaptive difficulty (`adaptiveEase`) is not applied by any game yet; see the status line.
