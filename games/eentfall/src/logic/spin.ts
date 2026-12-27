import { isBlocked, type Grid } from './board';
import type { Piece, Rotation } from './pieces';

export type Spin = 'none' | 'mini' | 'full';

const CORNERS: readonly (readonly [number, number])[] = [
  [0, 0],
  [2, 0],
  [0, 2],
  [2, 2],
];
/** The two corners the T's nose points at, per rotation state. */
const FRONT: Record<Rotation, readonly number[]> = { 0: [0, 1], 1: [1, 3], 2: [2, 3], 3: [0, 2] };
const LAST_KICK_INDEX = 4;

/** Guideline T-spin test: last move was a rotation and 3 of the 4 corners are filled. */
export function detectSpin(
  grid: Grid,
  piece: Piece,
  lastWasRotation: boolean,
  kickIndex: number,
): Spin {
  if (piece.type !== 'T' || !lastWasRotation) return 'none';
  const filled = CORNERS.map(([dx, dy]) => isBlocked(grid, piece.x + dx, piece.y + dy));
  if (filled.filter(Boolean).length < 3) return 'none';
  const frontBoth = FRONT[piece.rotation].every((index) => filled[index]);
  return frontBoth || kickIndex === LAST_KICK_INDEX ? 'full' : 'mini';
}
