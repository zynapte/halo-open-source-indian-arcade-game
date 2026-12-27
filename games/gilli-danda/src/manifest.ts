import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'gilli-danda',
  name: 'Gilli Danda',
  category: 'street',
  tagline: 'Tip it up, smack it away, beat the fielders',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'stick',
  credits:
    'Based on gilli-danda, a traditional street game of the Indian subcontinent. Original implementation for Nukkad Arcade.',
  accent: '#D9A066',
  coverImage: '/banners/gilli-danda.svg',
  scoring: { direction: 'higher', unit: 'danda', format: 'int' },
  modes: [
    {
      id: 'classic',
      name: 'Classic',
      description: 'Three turns; distance is counted in danda lengths',
    },
    { id: 'daily', name: 'Daily', description: 'Same wind and fielders for everyone today' },
  ],
  tier: 'free',
  status: 'live',
};
