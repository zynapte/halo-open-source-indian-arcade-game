import type { GameManifest } from '@halo/game-sdk';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'kancha',
  name: 'Kancha',
  category: 'street',
  tagline: 'Flick your shooter, knock the marbles out of the ring',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'marble',
  credits:
    'Based on kancha, the traditional marbles game played across India. Original implementation for Nukkad Arcade.',
  accent: '#38BDF8',
  coverImage: '/banners/kancha.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'classic', progressKey: LADDER_KEY },
  modes: [
    {
      id: 'classic',
      name: 'Classic',
      description: 'Clear the ring level after level with limited shots',
    },
    { id: 'daily', name: 'Daily', description: 'Same marble layouts for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
