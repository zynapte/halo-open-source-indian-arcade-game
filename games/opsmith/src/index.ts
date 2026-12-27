import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { OpsmithGame } from './opsmith-game';

export { manifest };

export function createGame(): Game {
  return new OpsmithGame();
}

export default createGame;
