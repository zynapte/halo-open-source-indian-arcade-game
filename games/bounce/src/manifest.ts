import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'bounce',
  name: 'Bounce',
  category: 'arcade',
  tagline: 'Bounce higher, grab coins, dodge the spikes',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'bolt',
  credits: 'Original implementation for Nukkad Arcade.',
  accent: '#FF8A3D',
  coverImage: '/banners/bounce.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    { id: 'classic', name: 'Classic', description: 'Climb as high as you can, endlessly' },
    { id: 'daily', name: 'Daily', description: 'Same tower for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
