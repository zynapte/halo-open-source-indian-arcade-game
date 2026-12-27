import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { MemoryGame } from './memory-game';

export { manifest };

export function createGame(): Game {
  return new MemoryGame();
}

export default createGame;
