import { CONFIG } from '../config';

export interface LetterCell {
  id: string;
  letter: string;
  points: number;
}

export type Grid = (LetterCell | null)[][];

/** Create a blank grid with dimensions from CONFIG. */
export function createEmptyGrid(cols = CONFIG.cols, rows = CONFIG.rows): Grid {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => null));
}

/** Find the lowest available row where a letter can land in a column. */
export function getDropRow(grid: Grid, col: number): number {
  if (col < 0 || col >= CONFIG.cols) return -1;
  for (let r = CONFIG.rows - 1; r >= 0; r--) {
    if (!grid[r]?.[col]) {
      return r;
    }
  }
  return -1; // Column full
}

/** Drop all floating letters down so there are no empty spaces beneath them. */
export function applyGravity(grid: Grid): { droppedCount: number; grid: Grid } {
  let droppedCount = 0;
  const next = createEmptyGrid(CONFIG.cols, CONFIG.rows);
  for (let col = 0; col < CONFIG.cols; col++) {
    let landing = CONFIG.rows - 1;
    for (let row = CONFIG.rows - 1; row >= 0; row--) {
      const cell = grid[row]?.[col];
      if (!cell) continue;
      (next[landing] as (LetterCell | null)[])[col] = cell;
      if (landing !== row) droppedCount++;
      landing--;
    }
  }
  return { droppedCount, grid: next };
}
