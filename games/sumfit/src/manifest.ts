import type { GameManifest } from '@halo/game-sdk';
import { CONFIG } from './config';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'sumfit',
  name: 'Sumfit',
  category: 'maths',
  tagline: 'Fit the numbers to hit the target',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'hexagon',
  credits:
    'Inspired by classic sum-to-target number puzzles. Original implementation for Nukkad Arcade.',
  accent: '#5EE6A8',
  coverImage: '/banners/sumfit.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'classic', progressKey: LADDER_KEY },
  modes: [
    {
      id: 'classic',
      name: 'Classic',
      description: 'Puzzle after puzzle, harder each time. Three mistakes',
    },
    { id: 'blitz', name: 'Blitz', description: 'Beat the clock: every solve adds time' },
    { id: 'daily', name: 'Daily', description: 'Five puzzles, the same for everyone today' },
  ],
  lives: { base: CONFIG.maxStrikes, modes: ['classic'] },
  tier: 'free',
  status: 'live',
};
