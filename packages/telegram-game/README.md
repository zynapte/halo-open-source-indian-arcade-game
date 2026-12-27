# @halo/telegram-game

Wraps one arcade game as a [Telegram Mini App](https://core.telegram.org/bots/webapps).
Build with `pnpm build:platform telegram <game-id>`; see `tools/build-platform.mjs`.

- `src/adapter.ts` maps the shared `PlatformAdapter` onto `Telegram.WebApp`: `ready`, `expand`,
  `disableVerticalSwipes` (so swipes do not close the app), CloudStorage saves (chunked under the
  4096 character value limit), `activated`/`deactivated` pause events and haptic feedback.
- There is no client-side leaderboard: Telegram scores need a bot server (`setGameScore`), so no score is sent.
- Outside Telegram (or on clients older than Bot API 6.9) saves fall back to `localStorage`.
