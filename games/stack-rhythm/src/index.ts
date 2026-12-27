import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { StackRhythmGame } from './stack-rhythm-game';

export { manifest };

export function createGame(): Game {
  return new StackRhythmGame();
}

export default createGame;
