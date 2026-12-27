import type { GameManifest } from '@halo/game-sdk';
import { CONFIG } from './config';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'nukkad-nawab',
  name: 'Nukkad Nawab',
  category: 'street',
  tagline: 'Run the corner kirana: fill the bag, give exact change',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'coins',
  credits: 'An original arcade game for Nukkad Arcade.',
  accent: '#F6BD2F',
  coverImage: '/banners/nukkad-nawab.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'classic', progressKey: LADDER_KEY },
  modes: [
    { id: 'classic', name: 'Classic', description: 'Serve the queue until the shop shuts' },
    { id: 'daily', name: 'Daily', description: 'The same customers for everyone today' },
  ],
  lives: { base: CONFIG.reputation },
  tier: 'free',
  status: 'live',
};
