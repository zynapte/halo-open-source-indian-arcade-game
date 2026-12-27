import type { Game } from '@halo/game-sdk';
import { HisaabGridGame } from './hisaab-grid-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new HisaabGridGame();
}

export default createGame;
