# @halo/youtube-playable

Wraps one arcade game as a [YouTube Playable](https://developers.google.com/youtube/gaming/playables).
Build with `pnpm build:platform youtube <game-id>`; see `tools/build-platform.mjs`.

- `index.html` loads the YouTube Playables SDK before the game bundle.
- `src/adapter.ts` maps the shared `PlatformAdapter` onto the `ytgame` global
  (`firstFrameReady`, `gameReady`, `saveData`/`loadData`, `sendScore`, pause/resume, audio state).
