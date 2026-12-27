import type { Game } from '@halo/game-sdk';
import { BookCricketGame } from './book-cricket-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new BookCricketGame();
}
