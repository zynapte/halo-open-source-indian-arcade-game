import { resolve } from 'node:path';
import { defineConfig, type UserConfig } from 'vite';

/**
 * Shared Vite config for every platform package. `tools/build-platform.mjs` sets GAME_ID,
 * GAME_MODE and OUT_DIR; the selected game is aliased in as `@playable/game`.
 */
export function platformViteConfig(packageDir: string): UserConfig {
  const gameId = process.env.GAME_ID ?? '';
  const root = resolve(packageDir, '../..');
  return defineConfig({
    // Relative paths only: these bundles are served from a sub-path, so absolute URLs break.
    base: './',
    define: {
      __GAME_ID__: JSON.stringify(gameId),
      __GAME_MODE__: JSON.stringify(process.env.GAME_MODE ?? ''),
    },
    resolve: {
      alias: { '@playable/game': resolve(root, 'games', gameId, 'src/index.ts') },
    },
    server: { fs: { allow: [root] } },
    build: {
      outDir: process.env.OUT_DIR ?? resolve(packageDir, 'dist'),
      emptyOutDir: true,
      target: 'es2020',
      sourcemap: false,
      // Keep every asset a separate file so the bundle checker can size each one.
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 512,
    },
  });
}
