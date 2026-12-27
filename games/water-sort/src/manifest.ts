import type { GameManifest } from '@halo/game-sdk';
import { LEVELS_KEY } from './config';

export const manifest: GameManifest = {
  id: 'water-sort',
  name: 'Water Color Sort',
  category: 'puzzle',
  tagline: 'Sort the vibrant fluids into matching tubes',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'flask',
  credits:
    'Inspired by the sort-puzzle genre of mobile games, such as ball sort and water sort puzzles, whose original inventor is unclear. Original implementation for Nukkad Arcade.',
  accent: '#06B6D4',
  coverImage: '/banners/water-sort.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'levels', progressKey: LEVELS_KEY },
  modes: [
    {
      id: 'levels',
      name: 'Levels',
      description: 'Endless puzzles from beginner to chemistry master',
    },
    {
      id: 'blitz',
      name: 'Blitz',
      description: 'Solve as many test tube puzzles as you can in 3 minutes',
    },
    {
      id: 'daily',
      name: 'Daily Sort',
      description: 'A shared daily puzzle challenge for everyone today',
    },
  ],
  launchModes: ['levels', 'blitz', 'daily'],
  tier: 'free',
  status: 'live',
};
