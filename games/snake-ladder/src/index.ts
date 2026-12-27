import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { SnakeLadderGame } from './snake-ladder-game';

export { manifest };

export function createGame(): Game {
  return new SnakeLadderGame();
}
