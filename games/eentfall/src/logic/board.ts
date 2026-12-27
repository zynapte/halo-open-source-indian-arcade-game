import { CONFIG, type TetrominoType } from '../config';
import { cellsOf, shifted, type Piece } from './pieces';

export type Grid = (TetrominoType | null)[][];

export function createEmptyGrid(): Grid {
  return Array.from({ length: CONFIG.totalRows }, () =>
    Array<TetrominoType | null>(CONFIG.cols).fill(null),
  );
}

/** True when `x,y` is outside the walls/floor or on a filled square. Space above the board is free. */
export function isBlocked(grid: Grid, x: number, y: number): boolean {
  if (x < 0 || x >= CONFIG.cols || y >= CONFIG.totalRows) return true;
  return y >= 0 && grid[y]?.[x] !== null;
}

export function fits(grid: Grid, piece: Piece): boolean {
  return cellsOf(piece).every((cell) => !isBlocked(grid, cell.x, cell.y));
}

/** New grid with the piece merged in. */
export function lockInto(grid: Grid, piece: Piece): Grid {
  const next = grid.map((row) => [...row]);
  for (const { x, y } of cellsOf(piece)) {
    const row = next[y];
    if (row && y >= 0) row[x] = piece.type;
  }
  return next;
}

export interface ClearOutcome {
  grid: Grid;
  rows: number[];
}

/** Remove full rows; `rows` lists their indices (before removal) for effects. */
export function clearLines(grid: Grid): ClearOutcome {
  const rows = grid.flatMap((row, index) => (row.every((cell) => cell !== null) ? [index] : []));
  if (rows.length === 0) return { grid, rows };
  const kept = grid.filter((_, index) => !rows.includes(index));
  const padding = rows.map(() => Array<TetrominoType | null>(CONFIG.cols).fill(null));
  return { grid: [...padding, ...kept], rows };
}

export const isEmptyGrid = (grid: Grid): boolean =>
  grid.every((row) => row.every((cell) => cell === null));

/** Lowest `y` the piece can fall to. */
export function ghostY(grid: Grid, piece: Piece): number {
  let dropped = 0;
  while (fits(grid, shifted(piece, 0, dropped + 1))) dropped++;
  return piece.y + dropped;
}

/** Every square of the piece sits in the hidden rows: the stack topped out. */
export const isLockOut = (piece: Piece): boolean =>
  cellsOf(piece).every((cell) => cell.y < CONFIG.hiddenRows);
