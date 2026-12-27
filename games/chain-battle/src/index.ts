import type { Game } from '@halo/game-sdk';
import { ChainBattleGame } from './chain-battle-game';
import { manifest } from './manifest';

export { manifest };

export function createGame(): Game {
  return new ChainBattleGame();
}
