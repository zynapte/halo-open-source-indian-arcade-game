import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'snake-ladder',
  name: 'Snake & Ladder',
  category: 'street',
  tagline: 'Race to 100 against the CPU or friends. Reroll the bad ones.',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'dice',
  credits:
    'Based on Snakes and Ladders, which descends from the ancient Indian game Moksha Patam. Original implementation for Nukkad Arcade.',
  accent: '#8B5CF6',
  coverImage: '/banners/snake-ladder.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    {
      id: 'classic',
      name: 'Classic Board',
      description: 'The traditional board with 9 ladders and 10 snakes',
    },
    {
      id: 'daily',
      name: 'Daily Board',
      description: 'A new snake and ladder layout, the same for everyone today',
    },
    {
      id: 'party2',
      name: '2 Players',
      description: 'Pass the device back and forth with a friend',
    },
    {
      id: 'party3',
      name: '3 Players',
      description: 'Three friends take turns on one device',
    },
    {
      id: 'party4',
      name: '4 Players',
      description: 'Four friends take turns on one device',
    },
  ],
  /** Fewer choices at launch: the other modes stay in the game but are hidden for now. */
  launchModes: ['classic', 'daily', 'party2'],
  tier: 'free',
  status: 'live',
};
