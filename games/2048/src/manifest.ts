import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: '2048',
  name: '2048',
  category: 'puzzle',
  tagline: 'Merge tiles to reach 2048',
  version: '0.2.0',
  sdkVersion: '^0.1.0',
  icon: 'grid',
  credits:
    '2048 was created by Gabriele Cirulli (2014). Original implementation for Nukkad Arcade.',
  accent: '#34D399',
  coverImage: '/banners/2048.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    { id: 'classic', name: 'Classic', description: 'The original 4x4 puzzle with 3 undos' },
    { id: 'timed', name: 'Blitz', description: 'Score as much as you can in 3 minutes' },
    { id: 'daily', name: 'Daily', description: 'Same tile sequence for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
