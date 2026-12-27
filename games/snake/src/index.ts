import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { SnakeGame } from './snake-game';

export { manifest };

export function createGame(): Game {
  return new SnakeGame();
}

export default createGame;
