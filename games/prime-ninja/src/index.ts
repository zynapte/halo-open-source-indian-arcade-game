import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { PrimeNinjaGame } from './prime-ninja-game';

export { manifest };

export function createGame(): Game {
  return new PrimeNinjaGame();
}
