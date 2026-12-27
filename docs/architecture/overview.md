# Architecture overview

A pnpm monorepo: one Svelte 5 launcher, one package per game, shared libraries, and a Tauri 2 (Rust) shell.

```text
app/            launcher (Svelte 5 + Vite)
games/<id>/     one package per game
packages/       shared libraries and web platform wrappers
src-tauri/      native layer (Rust), Android and iOS projects
firebase/       Firestore rules and their tests
tools/          scaffolding, boundary, licence and size checks
scripts/        build, icon and release scripts
docs/           documentation
```

| Package | Role |
| --- | --- |
| `game-sdk` | Types only: the contract between a game and its host |
| `game-utils` | Framework-free helpers: seeded RNG, loop, grid, coins, lives, run rules |
| `game-host` | `GameSession`: lifecycle, errors, score submit, save and restore |
| `services` | Storage, audio, haptics, input, share, local multiplayer; Tauri and mock versions |
| `ui` | Design tokens, components, icons |
| `dev-harness` | Runs one game in the browser with mock services |
| `platform-core` | Runs one game inside a third-party web host |
| `youtube-playable`, `telegram-game`, `facebook-game` | Host adapters (`pnpm build:platform <host> <game-id>`) |

## Boundaries
`pnpm check:boundaries` enforces these (`tools/lib/rules.mjs`):

- A game uses only `@halo/game-sdk`, `@halo/game-utils` and dependencies in its own `package.json`. It never imports
  another game, `ui`, `services` or `game-host`.
- `game-sdk` has no runtime imports.
- `game-utils` and `game-host` do not depend on Svelte, Tauri or `ui`.
- `@tauri-apps/*` is used only in `app` and `packages/services`.

## How a game runs
1. `app/src/registry.ts` lists every game's manifest and a lazy `load()`.
2. The launcher shows the manifests. Opening a game loads its chunk and calls `createGame()`.
3. `GameSession` calls `mount`, `start`, `pause`, `resume`, `restart` and `destroy`.
4. The game reaches the outside world only through `GameContext` (input, audio, haptics, storage, RNG) and reports
   results with `ctx.report.gameOver()`.

Data lives on the device. Firebase and ads are optional layers: [firebase](../services/firebase.md),
[ads](../services/ads.md).
