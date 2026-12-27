import type { GameManifest } from '@halo/game-sdk';
import { LEVELS_KEY } from './config';

export const manifest: GameManifest = {
  id: 'sum-shover',
  name: 'Sum Shover',
  category: 'puzzle',
  tagline: 'Push blocks, bust equations & unlock chest',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'blocks',
  credits: 'Original implementation for Nukkad Arcade.',
  accent: '#F59E0B',
  coverImage: '/banners/sum-shover.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'levels', progressKey: LEVELS_KEY },
  modes: [
    {
      id: 'levels',
      name: 'Levels',
      description: 'Endless math block-pushing rooms, new every run',
    },
    {
      id: 'blitz',
      name: 'Blitz',
      description: '3-minute rapid-fire equation rooms with combo bonuses',
    },
    {
      id: 'daily',
      name: 'Daily Equation',
      description: 'Deterministic daily seeded vault shared globally',
    },
  ],
  launchModes: ['levels', 'blitz', 'daily'],
  tier: 'free',
  status: 'live',
};

export default manifest;
