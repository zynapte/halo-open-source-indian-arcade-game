import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { SweetSwapGame } from './sweet-swap-game';

export { manifest };

export function createGame(): Game {
  return new SweetSwapGame();
}

export default createGame;
