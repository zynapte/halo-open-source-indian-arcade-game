import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { BounceGame } from './bounce-game';

export { manifest };

export function createGame(): Game {
  return new BounceGame();
}

export default createGame;
