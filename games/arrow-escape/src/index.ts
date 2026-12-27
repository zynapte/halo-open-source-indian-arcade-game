import type { Game } from '@halo/game-sdk';
import { ArrowEscapeGame } from './arrow-escape-game';
import { manifest } from './manifest';

export { manifest, ArrowEscapeGame };

export function createGame(): Game {
  return new ArrowEscapeGame();
}

export default createGame;
