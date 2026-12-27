# Contributing to Nukkad Arcade

## Before you start
- Bugs and small fixes: open a pull request directly.
- New games or larger changes: open an issue first so we can agree on the idea.

## Set up
Follow [setup](docs/getting-started/setup.md). Web work needs only Node and pnpm.

AI coding assistants: project skills with these rules are in `.claude/skills/`.

## Workflow
1. Fork and branch from `main`.
2. Make one focused change, with tests for logic.
3. Run the checks:
   ```bash
   pnpm lint && pnpm typecheck && pnpm test && pnpm check:boundaries
   pnpm check:licenses   # needs cargo-deny; run when you change dependencies
   ```
   For Rust changes, also run in `src-tauri/`: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`,
   `cargo test` (run `pnpm icons` once first).
4. Open a pull request. Say what changed, why, and how you tested it. Add a screenshot for UI changes.

## Conventions
- `pnpm format` applies Prettier. ESLint limits: 200 lines per file, 40 per function, complexity 10.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `fix(ios): ...`,
  `feat(snake): ...`, `docs: ...`.
- Respect the [package boundaries](docs/architecture/overview.md#boundaries).
- UI text goes through `t()` with a key in `app/src/i18n/locales/`; see
  [languages](docs/guides/languages-and-themes.md).
- No emoji in the UI. Use the existing icon sets.

## Games and assets
See [adding a game](docs/guides/adding-a-game.md). Only contribute work you have the right to license, and record
every asset in the [asset register](docs/guides/assets.md).

## Never commit
Keys, keystores, `.env` files, `google-services.json`, `GoogleService-Info.plist`, or your Apple team id.

## Licensing
Contributions are accepted under [Apache-2.0](LICENSE), as described in section 5 of the license.
