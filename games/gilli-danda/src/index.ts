import type { Game } from '@halo/game-sdk';
import { GilliDandaGame } from './gilli-danda-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new GilliDandaGame();
}
