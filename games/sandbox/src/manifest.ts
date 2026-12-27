import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'sandbox',
  name: 'Sandbox',
  category: 'arcade',
  tagline: 'Platform test and dev sandbox',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'flask',
  accent: '#7C5CFF',
  coverImage: '/banners/sandbox.svg',
  scoring: {
    direction: 'higher',
    unit: 'pts',
    format: 'int',
  },
  modes: [
    { id: 'normal', name: 'Normal', description: 'Standard bouncing ball test' },
    { id: 'crash', name: 'Crash Test', description: 'Tests error boundary by crashing after 3s' },
  ],
  tier: 'free',
  status: 'live',
  debugOnly: true,
};
