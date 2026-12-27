import type { GameManifest } from '@halo/game-sdk';

export const manifest: GameManifest = {
  id: 'color-switch-dash',
  name: 'Rang Hop',
  category: 'arcade',
  tagline: 'Match your color, dash through rings, shatter the record',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'bolt',
  credits: 'Original implementation for Nukkad Arcade.',
  accent: '#F43F5E',
  coverImage: '/banners/rang-hop.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  modes: [
    {
      id: 'infinite',
      name: 'Infinite Dash',
      description: 'Endless neon obstacles that rotate and challenge your timing',
    },
    {
      id: 'daily',
      name: 'Daily Course',
      description: 'Same seeded sequence of obstacles for everyone today',
    },
  ],
  tier: 'free',
  status: 'live',
};
