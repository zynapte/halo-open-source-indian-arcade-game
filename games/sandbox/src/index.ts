import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { SandboxGame } from './sandbox-game';

export { manifest };

export function createGame(): Game {
  return new SandboxGame();
}
