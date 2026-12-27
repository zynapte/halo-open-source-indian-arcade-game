import type { GameManifest } from '@halo/game-sdk';
import { RUN } from './config';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'opsmith',
  name: 'Opsmith',
  category: 'maths',
  tagline: 'Forge the signs that hit the target',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'hexagon',
  credits: 'Original implementation for Nukkad Arcade.',
  accent: '#FF8A5B',
  coverImage: '/banners/opsmith.svg',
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
  lives: { base: RUN.maxStrikes, modes: ['classic'] },
  tier: 'free',
  status: 'live',
};
