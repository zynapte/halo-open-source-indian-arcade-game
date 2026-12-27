import type { Game } from '@halo/game-sdk';
import { KabaddiGame } from './kabaddi-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new KabaddiGame();
}
