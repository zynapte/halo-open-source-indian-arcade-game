import { createRng, packRun, unpackRun, type SavedRun } from '@halo/game-utils';
import { createInitialState, type GameState } from './logic/carrom-state';
import type { PocketEvent } from './logic/physics';

/** Everything needed to carry on a board, including a shot that is still rolling. */
export interface CarromRun {
  game: GameState;
  ratio: number;
  viewSide: 'south' | 'north' | 'west' | 'east';
  angle: number;
  pockets: PocketEvent[];
  noticeMs: number;
}

/** The daily is a board clear with the whole formation turned by an angle that comes from the day. */
function newBoard(mode: string, seed: string): GameState {
  if (mode !== 'daily') return createInitialState(mode);
  const game = createInitialState('solo');
  const centre = { ...game.pieces[0]! };
  const turn = createRng(seed).next() * Math.PI * 2;
  for (const piece of game.pieces) {
    const [dx, dy] = [piece.x - centre.x, piece.y - centre.y];
    piece.x = centre.x + dx * Math.cos(turn) - dy * Math.sin(turn);
    piece.y = centre.y + dx * Math.sin(turn) + dy * Math.cos(turn);
  }
  return game;
}

export const freshRun = (mode: string, seed: string): CarromRun => ({
  game: newBoard(mode, seed),
  ratio: 0.5,
  viewSide: 'south',
  angle: 0,
  pockets: [],
  noticeMs: 0,
});

/** Null before the first shot and after the last one: there is nothing to come back to. */
export function packCarrom(run: SavedRun<CarromRun>): SavedRun<CarromRun> | null {
  const { game } = run.state;
  const untouched = game.shots === 0 && game.phase === 'aim';
  return untouched || game.phase === 'game-over' ? null : packRun(run);
}

export function unpackCarrom(saved: unknown): SavedRun<CarromRun> | null {
  const run = unpackRun(saved, freshRun);
  if (!run) return null;
  const board = unpackRun({ ...run, state: run.state.game }, createInitialState);
  return board ? run : null;
}
