import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'stack-rhythm',
  name: 'Stack Rhythm',
  category: 'arcade',
  tagline: 'Drop sliding blocks to the tempo',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'music',
  accent: '#00E5A8',
  coverImage: '/banners/stack-rhythm.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    {
      id: 'endless',
      name: 'Endless Stack',
      description: 'Stack as high as you can with tempo accelerating over time',
    },
    {
      id: 'rush',
      name: 'Rush Mode',
      description: 'High-speed rhythm challenge starting at 130 BPM',
    },
    {
      id: 'daily',
      name: 'Daily Stack',
      description: 'Identical tempo and sliding pattern for all players today',
    },
  ],
  tier: 'free',
  status: 'live',
  credits: 'Original implementation for Nukkad Arcade.',
};
