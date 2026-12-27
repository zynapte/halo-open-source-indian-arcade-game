import type { Game } from '@halo/game-sdk';
import { SumShoverGame } from './sum-shover-game';
import { manifest } from './manifest';

export function createGame(): Game {
  return new SumShoverGame();
}

export { manifest, SumShoverGame };
export default createGame;
export type { BillyHudSnapshot, SavedBillyState } from './game-snapshot';
export * from './logic/types';
export * from './logic/equations';
export * from './logic/game';
export * from './logic/levels';
export * from './logic/persistence';
