import type { GameManifest } from '@halo/game-sdk';
import { CONFIG } from './config';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'prime-ninja',
  name: 'Prime Ninja',
  category: 'maths',
  tagline: 'Slice the primes, spare the composites',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'sword',
  credits: 'Original implementation for Nukkad Arcade.',
  accent: '#00F0FF',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'classic', progressKey: LADDER_KEY },
  modes: [
    {
      id: 'classic',
      name: 'Classic',
      description: '3 strikes: miss a prime or slice a composite and you lose a strike!',
    },
    {
      id: 'blitz',
      name: '60s Blitz',
      description: 'Slice as many primes as possible before the clock runs out',
    },
    {
      id: 'daily',
      name: 'Daily',
      description: 'Daily seeded challenge for fair leaderboard competition',
    },
  ],
  lives: { base: CONFIG.maxStrikes, modes: ['classic'] },
  tier: 'free',
  status: 'live',
};
