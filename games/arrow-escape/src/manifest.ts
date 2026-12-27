import type { GameManifest } from '@halo/game-sdk';
import { LEVELS_KEY, TIMING } from './config';

export const manifest: GameManifest = {
  id: 'arrow-escape',
  name: 'Arrow Escape',
  category: 'puzzle',
  tagline: 'Slide unobstructed arrows off the grid',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'navigation',
  credits: 'Spatial logic unblocking puzzle for Nukkad Arcade.',
  accent: '#38BDF8',
  coverImage: '/banners/arrow-escape.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'levels', progressKey: LEVELS_KEY },
  modes: [
    {
      id: 'levels',
      name: 'Levels',
      description: 'Endless levels that grow from 4x4 to packed 11x9 mazes',
    },
    {
      id: 'blitz',
      name: 'Blitz',
      description: '3-minute rapid-fire untangling rush with time bonuses',
    },
    {
      id: 'daily',
      name: 'Daily',
      description: 'One shared deterministic arrow puzzle each day',
    },
  ],
  launchModes: ['levels', 'blitz', 'daily'],
  lives: { base: TIMING.maxLives, modes: ['levels'] },
  tier: 'free',
  status: 'live',
};

export default manifest;
