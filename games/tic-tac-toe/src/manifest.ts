import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'tic-tac-toe',
  name: 'Tic Tac Toe',
  category: 'versus',
  tagline: 'Classic 3-in-a-row with a neon twist',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'hash',
  credits:
    'Based on noughts and crosses, a classic game of ancient origin with no single creator. Original implementation for Nukkad Arcade.',
  accent: '#00F0FF',
  coverImage: '/banners/tic-tac-toe.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    {
      id: 'streak',
      name: 'Endless Streak',
      description: 'Win consecutive rounds against advancing AI',
    },
    {
      id: 'ai-hard',
      name: 'Vs Impossible AI',
      description: 'Unbeatable minimax AI: test your wits',
    },
    {
      id: 'pass2',
      name: 'Pass & Play',
      description: 'Two players taking turns on one device',
    },
    {
      id: 'grid5',
      name: '5x5 Grid',
      description: '4-in-a-row battle on an expanded tactical board',
    },
    {
      id: 'daily',
      name: 'Daily',
      description: 'Today’s win streak against the same opponent for everyone',
    },
  ],
  launchModes: ['streak', 'ai-hard', 'pass2'],
  tier: 'free',
  status: 'live',
};
