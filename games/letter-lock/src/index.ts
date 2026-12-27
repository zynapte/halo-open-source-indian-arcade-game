import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { LetterLockGame } from './letter-lock-game';

export { manifest };

export function createGame(): Game {
  return new LetterLockGame();
}
