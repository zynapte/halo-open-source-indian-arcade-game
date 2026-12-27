---
name: halo-architecture
description: Nukkad Arcade repo structure, package boundaries, coding standards and checks. Use before changing code in app/, packages/, games/, src-tauri/, tools/ or scripts/.
---

# Nukkad Arcade architecture and best practices

## Read first
- `docs/architecture/overview.md`: packages, boundaries, how a game runs
- `docs/architecture/deviations.md`: where the code departs from the original spec
- `docs/architecture/run-rules.md`: lives, levels, scoring (before touching them)
- `docs/architecture/p2p.md`: local multiplayer
- `docs/services/firebase.md`, `docs/services/ads.md`: optional services

## Rules
- Always use reusable components. Check `packages/ui` and `packages/game-utils` first. When two places need the same
  thing, move it there instead of copying.
- Respect package boundaries (`tools/lib/rules.mjs`). Games use only `@halo/game-sdk`, `@halo/game-utils` and their
  own dependencies. `@tauri-apps/*` stays in `app` and `packages/services`.
- ESLint limits: 200 lines per file, 40 per function, complexity 10, depth 3, 4 parameters. No `any`.
- Put logic in pure functions with tests; keep DOM and canvas code separate.
- Offline first: features must work with no network and no account. Firebase and ads stay optional.
- UI text goes through `t()` with keys in `app/src/i18n/locales/`.
- Do not hand-edit generated icons. Change `app-icon.svg` and run `pnpm icons`.
- Never commit keys, keystores, `.env` files or Firebase config files.
- A deliberate departure from a documented design goes in `docs/architecture/deviations.md`.
- Update the matching doc when behaviour changes.

## Verify
```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm check:boundaries
pnpm check:licenses   # when dependencies change (needs cargo-deny)
```
Rust, in `src-tauri/` (run `pnpm icons` once first):
`cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test`
