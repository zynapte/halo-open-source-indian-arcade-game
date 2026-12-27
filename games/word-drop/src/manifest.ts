import type { GameManifest } from '@halo/game-sdk';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'word-drop',
  name: 'Word Drop',
  category: 'word',
  tagline: 'Letters fall, words clear rows',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'type',
  accent: '#FF4D6D',
  coverImage: '/banners/word-drop.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'marathon', progressKey: LADDER_KEY },
  modes: [
    {
      id: 'marathon',
      name: 'Marathon',
      description: 'Classic survival: letters fall faster as words are cleared',
    },
    {
      id: 'blitz',
      name: '2-Min Blitz',
      description: 'Score maximum word points in 120 seconds',
    },
    {
      id: 'daily',
      name: 'Daily Bag',
      description: 'Identical seeded letter stream for everyone today',
    },
  ],
  tier: 'free',
  status: 'live',
  credits: 'Original implementation for Nukkad Arcade.',
};
