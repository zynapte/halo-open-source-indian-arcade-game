import { defineConfig } from 'vite';

/** The game id/mode/seed come from `pnpm dev:game <id> --mode <m> --seed <s>` (tools/dev-game.mjs). */
export default defineConfig({
  define: {
    __GAME_ID__: JSON.stringify(process.env.GAME_ID ?? ''),
    __GAME_MODE__: JSON.stringify(process.env.GAME_MODE ?? ''),
    __GAME_SEED__: JSON.stringify(process.env.GAME_SEED ?? ''),
  },
  server: { port: 3000, open: false, fs: { allow: ['../..'] } },
});
