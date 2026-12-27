import { createRng } from '@halo/game-utils';
import { CONFIG, type TetrominoType } from '../src/config';
import { createEmptyGrid, type Grid } from '../src/logic/board';
import { spawnPiece, type Piece } from '../src/logic/pieces';
import { GameState } from '../src/logic/state';

/** Grid from rows of text (bottom of the board last); `X` filled, `.` empty. Rows are bottom-aligned. */
export function gridFrom(rows: string[], fill: TetrominoType = 'I'): Grid {
  const grid = createEmptyGrid();
  rows.forEach((text, index) => {
    const y = CONFIG.totalRows - rows.length + index;
    [...text].forEach((ch, x) => {
      if (ch === 'X') (grid[y] as (TetrominoType | null)[])[x] = fill;
    });
  });
  return grid;
}

export const piece = (
  type: TetrominoType,
  x: number,
  y: number,
  rotation: Piece['rotation'] = 0,
): Piece => ({
  ...spawnPiece(type),
  x,
  y,
  rotation,
});

export function newState(mode = 'marathon', seed = 'test'): GameState {
  return new GameState(mode, createRng(seed));
}

/** Put the state's active piece and grid directly, for rule tests. */
export function setup(state: GameState, grid: Grid, active: Piece): GameState {
  state.grid = grid;
  state.piece = active;
  return state;
}
