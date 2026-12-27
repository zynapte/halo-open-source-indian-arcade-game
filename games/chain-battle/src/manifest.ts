import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'chain-battle',
  name: 'Chain Battle',
  category: 'versus',
  tagline: 'Fill cells, trigger explosions, capture the board',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'flame',
  credits:
    'Inspired by the classic Chain Reaction critical-mass board game, whose exact origin is uncertain. Original implementation for Nukkad Arcade.',
  accent: '#22E66B',
  coverImage: '/banners/chain-battle.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    { id: 'ai-easy', name: 'Vs AI: Beginner', description: 'Relaxed opponent that plays safe' },
    { id: 'ai-medium', name: 'Vs AI: Intermediate', description: 'Hunts your weak cells' },
    { id: 'ai-hard', name: 'Vs AI: Expert', description: 'Looks ahead and plans counterattacks' },
    { id: 'pass2', name: 'Pass & Play: 2', description: 'Two players on one device' },
    { id: 'pass3', name: 'Pass & Play: 3', description: 'Three players on one device' },
    { id: 'pass4', name: 'Pass & Play: 4', description: 'Four players on one device' },
    {
      id: 'daily',
      name: 'Daily',
      description: 'Today’s match against the same opponent for everyone',
    },
  ],
  /** Fewer choices at launch: the other modes stay in the game but are hidden for now. */
  launchModes: ['ai-medium', 'ai-hard', 'pass2'],
  tier: 'free',
  status: 'live',
};
