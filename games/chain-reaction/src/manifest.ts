import type { GameManifest } from '@halo/game-sdk';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'chain-reaction',
  name: 'Orb Cascade',
  category: 'puzzle',
  tagline: 'Three taps. One huge cascade.',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'bolt',
  credits:
    'Inspired by the classic Chain Reaction critical-mass board game, whose exact origin is uncertain. Original implementation for Nukkad Arcade.',
  accent: '#7C5CFF',
  coverImage: '/banners/chain-reaction.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'classic', progressKey: LADDER_KEY },
  modes: [
    { id: 'classic', name: 'Classic', description: 'Endless levels, a new board every run' },
    { id: 'daily', name: 'Daily', description: 'Same boards for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
