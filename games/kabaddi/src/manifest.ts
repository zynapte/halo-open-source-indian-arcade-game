import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'kabaddi',
  name: 'Kabaddi',
  category: 'street',
  tagline: 'Raid, tackle and out-score the CPU team',
  version: '0.2.0',
  sdkVersion: '^0.1.0',
  icon: 'shield',
  credits:
    'Based on kabaddi, a traditional contact team sport of South Asia. Original implementation for Nukkad Arcade.',
  accent: '#FF8A3D',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    { id: 'classic', name: 'Match', description: 'Twelve raids: six raiding, six defending' },
    { id: 'daily', name: 'Daily', description: 'Same defences and raiders for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
