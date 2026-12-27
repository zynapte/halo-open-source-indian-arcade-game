import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { EentfallGame } from './eentfall-game';

export { manifest };

export function createGame(): Game {
  return new EentfallGame();
}

export default createGame;
