import type { Game } from '@halo/game-sdk';
import { KanchaGame } from './kancha-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new KanchaGame();
}
