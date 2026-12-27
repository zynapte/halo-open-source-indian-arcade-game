import type { GameManifest } from '@halo/game-sdk';
import { CONFIG } from './config';
import { LADDER_KEY } from '@halo/game-utils';

export const manifest: GameManifest = {
  id: 'hangman',
  name: 'Hangman',
  category: 'word',
  tagline: 'Guess the word before the gallows is built',
  version: '0.1.0',
  sdkVersion: '^0.1.0',
  icon: 'gallows',
  credits:
    'Based on hangman, a traditional pencil-and-paper word-guessing game with no single known creator. Original implementation for Nukkad Arcade.',
  accent: '#FFC857',
  coverImage: '/banners/hangman.svg',
  scoring: { direction: 'higher', unit: 'pts', format: 'int' },
  levels: { mode: 'endless', progressKey: LADDER_KEY },
  modes: [
    {
      id: 'endless',
      name: 'Endless',
      description: 'Keep solving words; one lost word ends the run',
    },
    { id: 'daily', name: 'Daily', description: 'Same five words for everyone today' },
  ],
  lives: { base: CONFIG.maxWrong },
  tier: 'free',
  status: 'live',
};
