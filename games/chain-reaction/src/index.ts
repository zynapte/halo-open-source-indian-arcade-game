import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { ChainReactionGame } from './chain-reaction-game';

export { manifest };

export function createGame(): Game {
  return new ChainReactionGame();
}
