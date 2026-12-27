---
name: halo-new-game
description: Create or change a game in games/. Covers scaffolding, the Game contract, registration, lives, scoring and originality rules.
---

# Nukkad Arcade games

## Read first
- `docs/guides/adding-a-game.md`: scaffold and registration steps
- `packages/game-sdk/src/game.ts`, `context.ts`, `manifest.ts`: the contract
- `docs/architecture/run-rules.md`: lives modes, level curves, stars
- `packages/game-utils/src/{coins,gamification,gamification-data,lives}.ts` (coins, XP, mastery, lives)

`games/snake` is a good reference: `logic/`, `view/`, and a class extending `CanvasGame` from `@halo/game-utils`.

## Best practices
- Start with `pnpm new:game <id>`. The id is permanent (database key).
- Set the manifest `category` (home screen shelf); the scaffold defaults to `arcade`.
- Rules in `src/logic/`, pure and tested. Drawing in `src/view/`. Tunables in `src/config.ts`.
- Randomness only through `ctx.rng(seed)`, so daily boards match for everyone.
- Use `ctx.input`, `ctx.audio`, `ctx.haptics`, `ctx.storage`, not browser APIs.
- `pause`, `resume`, `destroy` are safe to call twice. `destroy` removes all listeners, timers and DOM.
- Support `serialize` and `restore` when a run is worth resuming.
- Respect `ctx.safeArea()` and resizing. Test touch at phone size.
- Make `score` an integer in the unit the manifest declares, and check mastery thresholds against a real run.
- Own name, art, levels, audio and code. Never copy another product. Record assets in `docs/guides/assets.md`.

## Verify
`pnpm dev:game <id>`, then `pnpm --filter @games/<id> test && pnpm lint && pnpm check:boundaries`.

## Reuse first
- Check `@halo/game-utils` before writing a helper: `roundRect`, `inside`, `drawGlow`, `clamp`, `lerp`, easing,
  `bindActionKeys`, `PuzzleGame` and the puzzle HUD. When two games need the same code, move it there.
