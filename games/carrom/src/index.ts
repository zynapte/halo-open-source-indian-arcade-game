import type { Game } from '@halo/game-sdk';
import { CarromGame } from './carrom-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new CarromGame();
}
