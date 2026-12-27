import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const host = process.env.TAURI_DEV_HOST;
const tauriConfig = JSON.parse(
  readFileSync(new URL('../src-tauri/tauri.conf.json', import.meta.url), 'utf8'),
) as { version: string };

// Every target web view reads woff2, so the woff fallbacks in @fontsource would only bloat the app.
const woff2Only: Plugin = {
  name: 'woff2-only',
  enforce: 'pre',
  transform(code, id) {
    if (!/@fontsource\/.*\.css$/.test(id)) return undefined;
    return code.replace(/,\s*url\([^)]*\.woff\)\s*format\('woff'\)/g, '');
  },
};

export default defineConfig({
  plugins: [woff2Only, svelte()],
  define: { __APP_VERSION__: JSON.stringify(tauriConfig.version) },
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: 'ws', host, port: 1421 } : undefined,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  build: {
    target: ['es2021', 'chrome100', 'safari15'],
    outDir: 'dist',
    // Firestore is one 700 kB library that only loads on first sign-in or leaderboard use, so it cannot be split further.
    chunkSizeWarningLimit: 720,
    rollupOptions: {
      output: {
        // Keep big third-party code out of the app chunk so it is cached on its own and loads only when needed.
        manualChunks(id) {
          if (id.includes('node_modules/@firebase/firestore')) return 'firebase-firestore';
          if (id.includes('node_modules/@firebase/auth')) return 'firebase-auth';
          if (id.includes('node_modules/@firebase/')) return 'firebase-core';
          if (id.includes('node_modules/svelte/')) return 'svelte';
          return undefined;
        },
      },
    },
  },
});
