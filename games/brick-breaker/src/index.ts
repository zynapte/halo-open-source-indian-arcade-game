import type { Game } from '@halo/game-sdk';
import { BrickBreakerGame } from './brick-breaker-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new BrickBreakerGame();
}
