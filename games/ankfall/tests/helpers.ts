import type { Rng } from '@halo/game-sdk';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { emptyBoard } from '../src/logic/board';
import { createGame } from '../src/logic/game';
import type { Board, GameState, Piece } from '../src/logic/types';

export const rng = (seed = 'mt'): Rng => createRng(seed);

/** Board from rows of digits (top row first, bottom-aligned); `.` is empty. */
export function boardFrom(rows: string[]): Board {
  let board = emptyBoard();
  let id = 1;
  const offset = CONFIG.rows - rows.length;
  rows.forEach((text, r) =>
    [...text].forEach((ch, x) => {
      if (ch !== '.') board = board.set(x, offset + r, { id: id++, value: Number(ch) });
    }),
  );
  return board;
}

export const values = (board: Board): (number | null)[][] =>
  board.rows().map((row) => row.map((tile) => tile?.value ?? null));

export function stateWith(rows: string[], piece?: Piece, over: Partial<GameState> = {}): GameState {
  const base = createGame('classic', 'seed', rng());
  const board = boardFrom(rows);
  return {
    ...base,
    board,
    nextId: board.entries().length + 1,
    piece: piece ?? base.piece,
    ...over,
  };
}

export const pair = (
  a: number,
  b: number,
  ...at: [x?: number, y?: number, orientation?: Piece['orientation']]
): Piece => ({
  spec: { kind: 'pair', a, b },
  x: at[0] ?? 1,
  y: at[1] ?? 0,
  orientation: at[2] ?? 0,
});

export const op = (kind: 'mul2' | 'div2' | 'add1', x: number, y = 0): Piece => ({
  spec: { kind: 'op', op: kind },
  x,
  y,
  orientation: 0,
});
