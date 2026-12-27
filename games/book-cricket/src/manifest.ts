import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'book-cricket',
  name: 'Book Cricket',
  category: 'street',
  tagline: 'Open the book. Last digit is your shot.',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'book',
  credits:
    'Based on book cricket, a traditional schoolyard pastime played with the pages of a book. It has no single known creator. Original implementation for Nukkad Arcade.',
  accent: '#34D399',
  coverImage: '/banners/book-cricket.svg',
  scoring: { direction: 'higher', unit: 'runs', format: 'int' },
  modes: [
    { id: 'chase', name: 'Chase', description: 'Beat the target in 5 overs with 3 wickets' },
    { id: 'daily', name: 'Daily', description: 'Same target and pages for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
