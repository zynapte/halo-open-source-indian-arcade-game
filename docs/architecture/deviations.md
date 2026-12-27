# Design decisions

Record decisions that are not obvious from the code (what, why, when). "The spec" below is the original base-app
requirements document, which is no longer kept in the repo.

| ID | Date | Deviation | Reason |
|---|---|---|---|
| DEV-001 | 2026-11-11 | Initial workspace structure created | Baseline project layout setup |
| DEV-002 | 2026-11-12 | `score_submit` and `state_save` take a single `input` struct (`{ input: {...} }` from JS) instead of flat args | clippy `too_many_arguments`; one typed struct is also easier to test |
| DEV-003 | 2026-11-12 | Rust commands are thin wrappers over `&Connection` functions (`*_profiles`, `submit_score`, ...) | Makes every command unit-testable with in-memory SQLite (spec §14.5 tests) |
| DEV-004 | 2026-11-12 | (closed) lint override for legacy games removed; prime-pop and tetris now meet the size/complexity rules | Both games were rewritten |
| DEV-005 | 2026-11-12 | Manifest `emoji` field replaced by `icon` (name from `@halo/ui` icon set); added optional `credits` | No emoji anywhere in the UI; games' attribution now shown in Settings > Credits |
| DEV-006 | 2026-11-12 | Profile avatars render as icons on gradients (ids `av-01`..`av-12` unchanged) | Same no-emoji rule; stored ids stay compatible |
| DEV-007 | 2026-11-12 | `GameContext.rng` per-move forks in 2048 (`spawn-<move>`) | Undo cannot reroll tile spawns, so daily boards stay fair |
| DEV-008 | 2026-11-12 | Audio music crossfade (`fadeMs`) not implemented; `music()` swaps instantly | Not needed by any v1 game; revisit with Beat Tap |
| DEV-009 | 2026-11-12 | RNG `sfc32` corrected to the spec algorithm (increment `d` before mixing); golden vectors committed in `packages/game-utils/tests/rng-golden.json`, verified against an independent Python implementation | Earlier code used the pre-increment `d`, so sequences differed from the spec |
| DEV-010 | 2026-11-12 | `pnpm check:licenses` uses `pnpm licenses list --prod` instead of `license-checker-rseidelsohn` | The root package has no production deps, so license-checker scanned nothing and passed silently |
| DEV-011 | 2026-11-12 | Gesture `dragMove` is not rAF-throttled | No game consumes drag yet |
| DEV-012 | 2026-11-12 | `InputEvent` drag variants split into three union members in `game-sdk` | The combined variant made `input.on('dragMove', ...)` resolve its event type to `never` |
| DEV-013 | 2026-11-12 | Edited `src-tauri/gen/android`: `MainActivity.kt` (dark system-bar style, content padded by real window insets) and both `themes.xml` (transparent bars, light status/nav icons, cutout shortEdges) | Status-bar icons were dark on the dark UI and Android WebView does not report `env(safe-area-inset-*)`, so content sat under the status bar |
| DEV-014 | 2026-11-12 | `GameContext.safeArea()` added to the SDK | Canvas games need device insets to keep their HUD clear of the notch and gesture bar |
