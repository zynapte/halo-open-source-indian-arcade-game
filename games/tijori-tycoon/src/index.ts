import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { TijoriGame } from './tijori-game';

export { manifest };

export function createGame(): Game {
  return new TijoriGame();
}

export default createGame;
