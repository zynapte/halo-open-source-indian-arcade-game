import type { TetrominoType } from '../config';
import { fits, type Grid } from './board';
import { shifted, type Piece, type Rotation } from './pieces';

/** [dx, dy] with y pointing down. Tables below are the Guideline's (y up) and negated on read. */
type Kick = readonly [number, number];
type KickTable = Record<string, readonly Kick[]>;

const JLSTZ: KickTable = {
  '01': [
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ],
  '10': [
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ],
  '12': [
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ],
  '21': [
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ],
  '23': [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ],
  '32': [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ],
  '30': [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ],
  '03': [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ],
};

const I_KICKS: KickTable = {
  '01': [
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, -1],
    [1, 2],
  ],
  '10': [
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, 1],
    [-1, -2],
  ],
  '12': [
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, 2],
    [2, -1],
  ],
  '21': [
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, -2],
    [-2, 1],
  ],
  '23': [
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, 1],
    [-1, -2],
  ],
  '32': [
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, -1],
    [1, 2],
  ],
  '30': [
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, -2],
    [-2, 1],
  ],
  '03': [
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, 2],
    [2, -1],
  ],
};

const NO_KICK: readonly Kick[] = [[0, 0]];

export function kicksFor(type: TetrominoType, from: Rotation, to: Rotation): Kick[] {
  if (type === 'O') return [...NO_KICK];
  const table = type === 'I' ? I_KICKS : JLSTZ;
  return (table[`${from}${to}`] ?? NO_KICK).map(([dx, dy]) => [dx, dy === 0 ? 0 : -dy] as const);
}

export interface RotationResult {
  piece: Piece;
  /** Which of the five kick tests succeeded (0 = no kick needed). */
  kickIndex: number;
}

/** Rotate with SRS wall kicks. Returns null when every kick collides. */
export function tryRotate(grid: Grid, piece: Piece, direction: 1 | -1): RotationResult | null {
  const to = ((piece.rotation + direction + 4) % 4) as Rotation;
  const rotated: Piece = { ...piece, rotation: to };
  const kicks = kicksFor(piece.type, piece.rotation, to);
  for (const [index, [dx, dy]] of kicks.entries()) {
    const candidate = shifted(rotated, dx, dy);
    if (fits(grid, candidate)) return { piece: candidate, kickIndex: index };
  }
  return null;
}
