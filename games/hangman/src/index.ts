import type { Game } from '@halo/game-sdk';
import { HangmanGame } from './hangman-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new HangmanGame();
}
