import type { GameManifest } from '@halo/game-sdk';
import { RUN } from './config';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'crossmath',
  name: 'Hisaab Grid',
  category: 'maths',
  tagline: 'A crossword where the clues are sums',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'hexagon',
  credits:
    'Inspired by crossword puzzles, first published by Arthur Wynne in 1913, and cross-number puzzles. Original implementation for Nukkad Arcade.',
  accent: '#FFD166',
  coverImage: '/banners/hisaab-grid.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'classic', progressKey: LADDER_KEY },
  modes: [
    {
      id: 'classic',
      name: 'Classic',
      description: 'Grid after grid, harder each time. Three mistakes',
    },
    { id: 'blitz', name: 'Blitz', description: 'Beat the clock: every solve adds time' },
    { id: 'daily', name: 'Daily', description: 'Five grids, the same for everyone today' },
  ],
  lives: { base: RUN.maxStrikes, modes: ['classic'] },
  tier: 'free',
  status: 'live',
};
