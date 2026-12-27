import type { GameManifest } from '@halo/game-sdk';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'tetris',
  name: 'Eentfall',
  category: 'puzzle',
  tagline: 'Stack falling blocks to clear lines',
  version: '0.2.0',
  sdkVersion: '^0.1.0',
  icon: 'blocks',
  accent: '#06B6D4',
  coverImage: '/banners/eentfall.svg',
  credits: 'Original implementation for Nukkad Arcade.',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'marathon', progressKey: LADDER_KEY },
  modes: [
    { id: 'marathon', name: 'Marathon', description: 'Endless: faster every 10 lines' },
    {
      id: 'sprint',
      name: '40 Lines Sprint',
      description: 'Clear 40 lines fast. Faster finish = higher score',
    },
    {
      id: 'daily',
      name: 'Daily Bag',
      description: 'Identical seeded piece order for everyone today',
    },
  ],
  tier: 'free',
  status: 'live',
};
