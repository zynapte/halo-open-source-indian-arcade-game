import type { Game } from '@halo/game-sdk';
import { manifest } from './manifest';
import { TicTacToeGame } from './tic-tac-toe-game';

export { manifest };

export function createGame(): Game {
  return new TicTacToeGame();
}
