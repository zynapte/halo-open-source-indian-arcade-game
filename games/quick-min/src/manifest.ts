import type { GameManifest } from '@halo/game-sdk';
import { CONFIG } from './config';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'quick-min',
  name: 'Quick Min',
  category: 'maths',
  tagline: 'Spot the lowest number before time is up',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'target',
  accent: '#10B981',
  coverImage: '/banners/quick-min.svg',
  credits:
    'Mental math speed arcade designed for student learning and sharp arithmetic. Original implementation for Nukkad Arcade.',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'survival', progressKey: LADDER_KEY },
  modes: [
    { id: 'rush', name: '60s Blitz', description: 'Solve as many cards as you can in 60 seconds' },
    {
      id: 'survival',
      name: 'Survival',
      description: 'Limited lives. Faster rounds as your streak grows',
    },
    {
      id: 'daily',
      name: 'Daily Seed',
      description: '20 standard mental math rounds for everyone today',
    },
  ],
  lives: { base: CONFIG.survivalLives, modes: ['survival'] },
  tier: 'free',
  status: 'live',
};
