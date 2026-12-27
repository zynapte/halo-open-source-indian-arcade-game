import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import type { Board, Candy } from './types';

const { cols: COLS, rows: ROWS } = CONFIG;
export const SIZE = COLS * ROWS;

export const idx = (col: number, row: number): number => row * COLS + col;
export const colOf = (i: number): number => i % COLS;
export const rowOf = (i: number): number => Math.floor(i / COLS);

export const plain = (kind: number): Candy => ({ kind, special: 'none' });

export function isAdjacent(a: number, b: number): boolean {
  const dc = Math.abs(colOf(a) - colOf(b));
  const dr = Math.abs(rowOf(a) - rowOf(b));
  return dc + dr === 1;
}

export interface Run {
  cells: number[];
  kind: number;
  dir: 'h' | 'v';
}

interface Line {
  start: number;
  step: number;
  len: number;
  dir: 'h' | 'v';
}

function scanLine(board: Board, line: Line): Run[] {
  const { start, step, len, dir } = line;
  const runs: Run[] = [];
  let cells: number[] = [];
  let kind = -1;
  const flush = (): void => {
    if (cells.length >= 3) runs.push({ cells, kind, dir });
  };
  for (let k = 0; k < len; k += 1) {
    const i = start + k * step;
    const k2 = board[i]?.kind ?? -1;
    if (k2 >= 0 && k2 === kind) {
      cells.push(i);
    } else {
      flush();
      kind = k2;
      cells = k2 >= 0 ? [i] : [];
    }
  }
  flush();
  return runs;
}

/** Every horizontal and vertical run of three or more matching candies. */
export function findRuns(board: Board): Run[] {
  const runs: Run[] = [];
  for (let r = 0; r < ROWS; r += 1)
    runs.push(...scanLine(board, { start: idx(0, r), step: 1, len: COLS, dir: 'h' }));
  for (let c = 0; c < COLS; c += 1)
    runs.push(...scanLine(board, { start: idx(c, 0), step: COLS, len: ROWS, dir: 'v' }));
  return runs;
}

export function swapCells(board: Board, a: number, b: number): Board {
  const next = [...board];
  next[a] = board[b] ?? null;
  next[b] = board[a] ?? null;
  return next;
}

/** A swap is legal when it makes a match, or when it involves a colour bomb. */
export function isValidSwap(board: Board, a: number, b: number): boolean {
  if (!isAdjacent(a, b)) return false;
  if (board[a]?.special === 'bomb' || board[b]?.special === 'bomb') return true;
  const swapped = swapCells(board, a, b);
  return findRuns(swapped).some((run) => run.cells.includes(a) || run.cells.includes(b));
}

export function findHint(board: Board): [number, number] | null {
  for (let i = 0; i < SIZE; i += 1) {
    if (colOf(i) < COLS - 1 && isValidSwap(board, i, i + 1)) return [i, i + 1];
    if (rowOf(i) < ROWS - 1 && isValidSwap(board, i, i + COLS)) return [i, i + COLS];
  }
  return null;
}

export const hasMoves = (board: Board): boolean => findHint(board) !== null;

/** Kinds that would complete a run of three if placed at `i` while filling in reading order. */
function bannedKinds(board: Board, i: number): Set<number> {
  const banned = new Set<number>();
  const pairBefore = (step: number, enough: boolean): void => {
    const first = board[i - step]?.kind;
    if (enough && first !== undefined && first === board[i - 2 * step]?.kind) banned.add(first);
  };
  pairBefore(1, colOf(i) >= 2);
  pairBefore(COLS, rowOf(i) >= 2);
  return banned;
}

function fillRandom(rng: Rng, kinds: number): Board {
  const board: Board = new Array<Candy | null>(SIZE).fill(null);
  for (let i = 0; i < SIZE; i += 1) {
    const banned = bannedKinds(board, i);
    const options = Array.from({ length: kinds }, (_, k) => k).filter((k) => !banned.has(k));
    board[i] = plain(rng.pick(options));
  }
  return board;
}

/** Fresh board: no starting matches, at least one legal move. */
export function createBoard(rng: Rng, kinds: number = CONFIG.kinds): Board {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const board = fillRandom(rng, kinds);
    if (hasMoves(board)) return board;
  }
  throw new Error('could not build a playable board');
}

/** Re-deal the existing candies until there are no matches and a move exists. */
export function shuffleBoard(board: Board, rng: Rng): Board {
  const candies = board.filter((c): c is Candy => c !== null);
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const next: Board = rng.shuffle(candies);
    if (findRuns(next).length === 0 && hasMoves(next)) return next;
  }
  return createBoard(rng, Math.max(...candies.map((c) => c.kind)) + 1);
}
