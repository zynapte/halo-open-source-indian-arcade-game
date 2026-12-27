import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'snake',
  name: 'Snake',
  category: 'arcade',
  tagline: 'The classic: eat, grow, never touch yourself',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'target',
  credits: 'Original implementation for Nukkad Arcade.',
  accent: '#3EE0A0',
  coverImage: '/banners/snake.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    { id: 'classic', name: 'Classic', description: 'Walls are deadly. Speed climbs as you grow' },
    { id: 'portal', name: 'Portal', description: 'Slip through one edge, appear on the other' },
    { id: 'daily', name: 'Daily', description: 'Same food drops for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
