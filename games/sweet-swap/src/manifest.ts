import type { GameManifest } from '@halo/game-sdk';
import { LEVELS_KEY } from './config';

export const manifest: GameManifest = {
  id: 'sweet-swap',
  name: 'Sweet Swap',
  category: 'puzzle',
  tagline: 'Swap sweets, match three, chain combos',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'diamond',
  credits: 'Original implementation for Nukkad Arcade.',
  accent: '#FF5FA2',
  coverImage: '/banners/sweet-swap.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'journey', progressKey: LEVELS_KEY },
  modes: [
    {
      id: 'journey',
      name: 'Journey',
      description: 'Clear goals level by level: collect, jelly and score',
    },
    { id: 'classic', name: 'Classic', description: '30 moves, score as high as you can' },
    { id: 'timed', name: '60s Blitz', description: 'Match as fast as you can for one minute' },
    { id: 'daily', name: 'Daily', description: 'Same sweets for everyone today' },
  ],
  /** Fewer choices at launch: the other modes stay in the game but are hidden for now. */
  launchModes: ['journey', 'classic', 'daily'],
  tier: 'free',
  status: 'live',
};
