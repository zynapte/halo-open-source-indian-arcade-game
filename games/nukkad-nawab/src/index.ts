import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { NukkadGame } from './nukkad-game';

export { manifest };

export function createGame(): Game {
  return new NukkadGame();
}

export default createGame;
