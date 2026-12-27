import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { QuickMinGame } from './quick-min-game';

export { manifest };

export function createGame(): Game {
  return new QuickMinGame();
}

export default createGame;
