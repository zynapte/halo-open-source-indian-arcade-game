import type { Game } from '@halo/game-sdk';
import { RangHopGame } from './rang-hop-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new RangHopGame();
}
