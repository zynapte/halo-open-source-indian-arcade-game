import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { WaterSortGame } from './water-sort-game';

export { manifest };

export function createGame(): Game {
  return new WaterSortGame();
}
