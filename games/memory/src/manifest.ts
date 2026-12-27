import type { GameManifest } from '@halo/game-sdk';
import { CONFIG } from './config';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'memory',
  name: 'Memory',
  category: 'puzzle',
  tagline: 'Peek, remember, match every pair',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'hexagon',
  credits:
    'Based on the classic pairs card game, also known as Concentration. Original implementation for Nukkad Arcade.',
  accent: '#A06BFF',
  coverImage: '/banners/memory.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'classic', progressKey: LADDER_KEY },
  modes: [
    { id: 'classic', name: 'Classic', description: 'Level after level, with a limit on mistakes' },
    { id: 'blitz', name: 'Blitz', description: 'Beat the clock: matches add time, misses cost it' },
    { id: 'daily', name: 'Daily', description: 'One big board, the same for everyone today' },
  ],
  lives: { base: CONFIG.extraMisses, modes: ['classic'] },
  tier: 'free',
  status: 'live',
};
