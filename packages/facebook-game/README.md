# @halo/facebook-game

Wraps one arcade game as a [Facebook Instant Game](https://developers.facebook.com/docs/games/instant-games).
Build with `pnpm build:platform facebook <game-id>`; see `tools/build-platform.mjs`.

- `public/fbapp-config.json` is copied to the bundle root (required by Facebook).
- `src/adapter.ts` maps the shared `PlatformAdapter` onto `FBInstant`:
  `initializeAsync`, `setLoadingProgress`, `startGameAsync`, `player.getDataAsync/setDataAsync/flushDataAsync`,
  `onPause`, and leaderboards (`getLeaderboardAsync().setScoreAsync`).
- Leaderboards are named `<game-id>_<mode>` (dashes become underscores). Create them in the App Dashboard
  before launch; a missing leaderboard is logged and skipped.
