import { Grid } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Board, Pos, Tile } from './types';

export const emptyBoard = (): Board => new Grid<Tile>(CONFIG.cols, CONFIG.rows);

/** True when `x,y` is outside the walls/floor or on a tile. Space above the board is free. */
export function isBlocked(board: Board, x: number, y: number): boolean {
  if (x < 0 || x >= CONFIG.cols || y >= CONFIG.rows) return true;
  return y >= 0 && board.get(x, y) !== null;
}

/** Drop every tile to rest at the bottom of its column. Returns the same board when nothing moves. */
export function settle(board: Board): { board: Board; moved: boolean } {
  let next = emptyBoard();
  let moved = false;
  board.cols().forEach((column, x) => {
    let landing = CONFIG.rows - 1;
    for (let y = CONFIG.rows - 1; y >= 0; y--) {
      const tile = column[y];
      if (!tile) continue;
      next = next.set(x, landing, tile);
      if (landing !== y) moved = true;
      landing--;
    }
  });
  return { board: moved ? next : board, moved };
}

export interface Group {
  value: number;
  cells: Pos[];
}

/** Connected (4-way) groups of equal numbers with at least two tiles. */
export function findGroups(board: Board): Group[] {
  const seen = new Set<string>();
  const groups: Group[] = [];
  for (const { x, y, value } of board.entries()) {
    if (seen.has(`${x},${y}`)) continue;
    const cells = flood(board, { x, y }, value.value, seen);
    if (cells.length >= 2) groups.push({ value: value.value, cells });
  }
  return groups;
}

function flood(board: Board, start: Pos, value: number, seen: Set<string>): Pos[] {
  const cells: Pos[] = [];
  const stack: Pos[] = [start];
  seen.add(`${start.x},${start.y}`);
  while (stack.length > 0) {
    const cell = stack.pop() as Pos;
    cells.push(cell);
    for (const next of board.neighbors4(cell.x, cell.y)) {
      const key = `${next.x},${next.y}`;
      if (seen.has(key) || board.get(next.x, next.y)?.value !== value) continue;
      seen.add(key);
      stack.push(next);
    }
  }
  return cells;
}

/** The tile a merged group keeps: lowest on the board, then leftmost. */
export function anchorOf(cells: readonly Pos[]): Pos {
  return [...cells].sort((a, b) => b.y - a.y || a.x - b.x)[0] as Pos;
}

/** Row of the highest tile in a column, or null when the column is empty. */
export function topOf(board: Board, x: number): number | null {
  for (let y = 0; y < CONFIG.rows; y++) if (board.get(x, y)) return y;
  return null;
}
