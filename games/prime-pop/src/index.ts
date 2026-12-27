import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { PrimePopGame } from './prime-pop-game';

export { manifest };

export function createGame(): Game {
  return new PrimePopGame();
}

export default createGame;
