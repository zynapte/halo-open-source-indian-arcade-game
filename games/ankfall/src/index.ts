import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { AnkfallGame } from './ankfall-game';

export { manifest };

export function createGame(): Game {
  return new AnkfallGame();
}
