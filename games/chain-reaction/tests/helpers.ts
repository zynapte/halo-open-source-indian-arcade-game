import { Grid } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import type { Board, Orb } from '../src/logic/types';

/** Board from rows of digits (top row first); `.` is empty. Missing rows are empty. */
export function boardFrom(rows: string[]): Board {
  let id = 1;
  let board = new Grid<Orb>(CONFIG.cols, CONFIG.rows);
  const offset = CONFIG.rows - rows.length;
  rows.forEach((text, r) => {
    [...text].forEach((ch, x) => {
      if (ch !== '.') board = board.set(x, offset + r, { id: id++, value: Number(ch) });
    });
  });
  return board;
}

export const values = (board: Board): (number | null)[][] =>
  board.rows().map((row) => row.map((orb) => orb?.value ?? null));
