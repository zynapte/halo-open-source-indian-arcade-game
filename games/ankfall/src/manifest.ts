import type { GameManifest } from '@halo/game-sdk';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'math-tetris',
  name: 'Ankfall',
  category: 'maths',
  tagline: 'Drop numbers, merge sums, hit the target',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'blocks',
  accent: '#38BDF8',
  coverImage: '/banners/ankfall.svg',
  credits: 'Original implementation for Nukkad Arcade.',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'classic', progressKey: LADDER_KEY },
  modes: [
    { id: 'classic', name: 'Classic', description: 'Endless. A new tile order every run' },
    { id: 'daily', name: 'Daily', description: 'Same tile order for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
