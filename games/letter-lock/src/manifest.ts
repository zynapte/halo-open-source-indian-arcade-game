import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'letter-lock',
  name: 'Letter Lock',
  category: 'word',
  tagline: 'Crack the five-letter code in six tries',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'type',
  accent: '#2BB5A0',
  coverImage: '/banners/letter-lock.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    { id: 'classic', name: 'Streak', description: 'Solve word after word until one beats you' },
    { id: 'daily', name: 'Daily', description: 'One word, the same for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
