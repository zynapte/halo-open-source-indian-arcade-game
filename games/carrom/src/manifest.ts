import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'carrom',
  name: 'Carrom',
  category: 'street',
  tagline: 'Aim, slide, and flick your striker to pocket carrom men and the queen',
  version: '0.2.0',
  sdkVersion: '^0.1.0',
  icon: 'target',
  credits:
    'Based on carrom, a traditional tabletop game from the Indian subcontinent. Original implementation for Nukkad Arcade.',
  accent: '#D97706',
  coverImage: '/banners/carrom.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    {
      id: 'ai-easy',
      name: 'Vs AI: Novice',
      description: 'Relaxed AI opponent with casual aiming and gentle shots',
    },
    {
      id: 'ai-medium',
      name: 'Vs AI: Skilled',
      description: 'Competent AI opponent targeting direct pocket cuts',
    },
    {
      id: 'ai-hard',
      name: 'Vs AI: Master',
      description: 'Ruthless AI master with bank shots and high precision',
    },
    {
      id: 'pass2',
      name: 'Pass & Play: 2P',
      description: 'Two players on one device taking turns (White vs Black)',
    },
    {
      id: 'pass4',
      name: 'Pass & Play: 4P',
      description: 'Four players doubles on one device from all four sides (2v2)',
    },
    {
      id: 'solo',
      name: 'Board Clear',
      description: 'Pocket all pieces with minimal shots',
    },
    {
      id: 'daily',
      name: 'Daily',
      description: 'Clear the board of the day in as few shots as you can',
    },
  ],
  /** Fewer choices at launch: the other modes stay in the game but are hidden for now. */
  launchModes: ['ai-medium', 'ai-hard', 'pass2'],
  tier: 'free',
  status: 'live',
};
