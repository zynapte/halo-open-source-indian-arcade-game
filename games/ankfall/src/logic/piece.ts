import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { isBlocked, topOf } from './board';
import type { Board, OpKind, Orientation, Piece, PieceSpec, Pos } from './types';

const OFFSETS: Record<Orientation, Pos> = {
  0: { x: 1, y: 0 },
  1: { x: 0, y: 1 },
  2: { x: -1, y: 0 },
  3: { x: 0, y: -1 },
};

/** Highest number a falling tile may carry once `index` pieces have spawned. */
export function maxNumberAt(index: number): number {
  const step = Math.floor(index / CONFIG.piecesPerNumberStep);
  return Math.min(CONFIG.maxNumber, CONFIG.startMaxNumber + step);
}

function pickOperator(rng: Rng): OpKind {
  const entries = Object.entries(CONFIG.operatorWeights) as [OpKind, number][];
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = rng.next() * total;
  for (const [op, weight] of entries) {
    roll -= weight;
    if (roll < 0) return op;
  }
  return 'add1';
}

/** Piece number `index` of a run; depends only on the run's rng and the index. */
export function specAt(rng: Rng, index: number): PieceSpec {
  const own = rng.fork(`piece-${index}`);
  if (index > 0 && own.chance(CONFIG.operatorChance)) return { kind: 'op', op: pickOperator(own) };
  const max = maxNumberAt(index);
  return { kind: 'pair', a: own.int(1, max), b: own.int(1, max) };
}

export const spawn = (spec: PieceSpec): Piece => ({
  spec,
  x: spec.kind === 'pair' ? CONFIG.spawnCol : Math.floor(CONFIG.cols / 2),
  y: 0,
  orientation: 0,
});

/** Board cells a piece covers, with the number each carries (operators carry none). */
export function cellsOf(piece: Piece): { pos: Pos; value: number | null }[] {
  if (piece.spec.kind === 'op') return [{ pos: { x: piece.x, y: piece.y }, value: null }];
  const offset = OFFSETS[piece.orientation];
  return [
    { pos: { x: piece.x, y: piece.y }, value: piece.spec.a },
    { pos: { x: piece.x + offset.x, y: piece.y + offset.y }, value: piece.spec.b },
  ];
}

export const fits = (board: Board, piece: Piece): boolean =>
  cellsOf(piece).every(({ pos }) => !isBlocked(board, pos.x, pos.y));

export const shifted = (piece: Piece, dx: number, dy: number): Piece => ({
  ...piece,
  x: piece.x + dx,
  y: piece.y + dy,
});

/** Rotate a pair a quarter turn, nudging sideways once if a wall or tile is in the way. */
export function rotated(board: Board, piece: Piece): Piece | null {
  if (piece.spec.kind === 'op') return null;
  const turned: Piece = { ...piece, orientation: ((piece.orientation + 1) % 4) as Orientation };
  for (const dx of [0, -1, 1]) {
    const candidate = shifted(turned, dx, 0);
    if (fits(board, candidate)) return candidate;
  }
  return null;
}

/** Row the piece comes to rest on if dropped straight down. */
export function landingY(board: Board, piece: Piece): number {
  let drop = 0;
  while (fits(board, shifted(piece, 0, drop + 1))) drop++;
  return piece.y + drop;
}

/** Column and tile an operator will hit: the top tile of its column. */
export const operatorTarget = (board: Board, piece: Piece): Pos | null => {
  const row = topOf(board, piece.x);
  return row === null ? null : { x: piece.x, y: row };
};
