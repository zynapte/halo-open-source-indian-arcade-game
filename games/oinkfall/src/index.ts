import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { OinkfallGame } from './oinkfall-game';

export { manifest };

export function createGame(): Game {
  return new OinkfallGame();
}

export default createGame;
