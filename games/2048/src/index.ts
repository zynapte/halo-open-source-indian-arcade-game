import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { Game2048 } from './game-2048';

export { manifest };

export function createGame(): Game {
  return new Game2048();
}
