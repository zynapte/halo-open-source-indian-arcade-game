import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { SumfitGame } from './sumfit-game';

export { manifest };

export function createGame(): Game {
  return new SumfitGame();
}

export default createGame;
