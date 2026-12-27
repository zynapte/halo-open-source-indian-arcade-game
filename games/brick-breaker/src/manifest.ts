import type { GameManifest } from '@halo/game-sdk';
import { CONFIG } from './config';
import { LEVELS_KEY } from './config';

export const manifest: GameManifest = {
  id: 'brick-breaker',
  name: 'Brick Breaker',
  category: 'arcade',
  tagline: 'Smash through neon brick fortresses with paddle, balls, and power-ups',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'layers',
  credits: 'Original implementation for Nukkad Arcade.',
  accent: '#06B6D4',
  coverImage: '/banners/brick-breaker.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'campaign', progressKey: LEVELS_KEY },
  modes: [
    {
      id: 'campaign',
      name: 'Campaign',
      description: 'Progress through escalating levels of difficulty',
    },
    {
      id: 'endless',
      name: 'Endless',
      description: 'Survive infinite cascading waves with increasing speed',
    },
    { id: 'daily', name: 'Daily', description: 'The same walls for everyone today' },
  ],
  lives: { base: CONFIG.lives.starting },
  tier: 'free',
  status: 'live',
};
