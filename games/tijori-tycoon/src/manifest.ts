import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'tijori-tycoon',
  name: 'Tijori Tycoon',
  category: 'street',
  tagline: 'Run the loan desk: approve the safe, reject the risky',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'coins',
  credits: 'An original arcade game for Nukkad Arcade.',
  accent: '#34D27B',
  coverImage: '/banners/tijori-tycoon.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    { id: 'classic', name: 'Classic', description: 'One shift at the loan desk' },
    { id: 'daily', name: 'Daily', description: 'The same applicants for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
