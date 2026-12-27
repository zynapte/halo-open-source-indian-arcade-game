import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'prime-pop',
  name: 'Prime Pop',
  category: 'maths',
  tagline: 'Tap numbers that add up to a prime',
  version: '0.2.0',
  sdkVersion: '^0.1.0',
  icon: 'hash',
  credits:
    'Inspired by classic sum-matching number puzzles. Original implementation for Nukkad Arcade.',
  accent: '#FFC857',
  coverImage: '/banners/prime-pop.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    { id: 'classic', name: 'Classic', description: 'Rows keep rising and speed up as you score' },
    { id: 'timed', name: '60s Blitz', description: 'Score as much as you can in one minute' },
    { id: 'daily', name: 'Daily', description: 'Same tiles for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
