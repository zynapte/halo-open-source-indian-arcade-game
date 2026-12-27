import { starsFor, type LivesMode } from '@halo/game-utils';
import type { BoardState } from './logic/types';

/** Stars for a cleared room: one for any clear, more for fewer mistakes, never more than 2 after a hint. */
export function roomStars(board: BoardState, livesMode: LivesMode, hinted: boolean): 1 | 2 | 3 {
  const mistakes = board.maxLives - board.lives;
  return starsFor(mistakes, { two: 1, three: 0, lowerIsBetter: true }, livesMode, hinted);
}

/** What the shell needs to count an attempt on a campaign room (it offers Relaxed after repeated fails). */
export function attemptReport(
  mode: string,
  room: number,
  cleared: boolean,
): { level?: number; cleared?: boolean } {
  return mode === 'levels' ? { level: room, cleared } : {};
}
