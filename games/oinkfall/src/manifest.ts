import type { GameManifest } from '@halo/game-sdk';
import { CONFIG } from './config';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'oinkfall',
  name: 'Oinkfall',
  category: 'arcade',
  tagline: 'Catch the coins, dodge the hammers, fill the bank',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'coins',
  credits: 'An original arcade game for Nukkad Arcade.',
  accent: '#FF6FA5',
  coverImage: '/banners/oinkfall.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'classic', progressKey: LADDER_KEY },
  modes: [
    { id: 'classic', name: 'Classic', description: 'Fill the bank level after level, endlessly' },
    { id: 'daily', name: 'Daily', description: 'The same coin rain for everyone today' },
  ],
  lives: { base: CONFIG.lives },
  tier: 'free',
  status: 'live',
};
