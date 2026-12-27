# @halo/platform-core

Platform-independent runtime that boots one arcade game inside a third-party host.
A platform package supplies a `PlatformAdapter` (SDK calls) and calls `bootGame`:

- `@halo/youtube-playable`: YouTube Playables
- `@halo/telegram-game`: Telegram Mini Apps
- `@halo/facebook-game`: Facebook Instant Games

Build them with `pnpm build:platform <youtube|telegram|facebook> <game-id...|--all>`.

What lives here: `SaveStore` (all progress in one JSON blob written through the adapter),
`createPlatformServices` (storage, scores, run records, audio gated by the adapter), the game-over
overlay, and `bootGame` (loading signals, save load, session start, pause/resume, score submit).
