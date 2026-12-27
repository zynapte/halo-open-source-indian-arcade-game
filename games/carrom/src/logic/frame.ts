import { CONFIG, type BoardSide } from '../config';

export interface Vec {
  x: number;
  y: number;
}

/**
 * Angle that turns the board so `side` ends up at the bottom of the screen. In that "shooter frame"
 * every player shoots upward from the bottom baseline, which keeps the AI and the input code identical
 * for all four seats.
 */
export const SIDE_ANGLE: Record<BoardSide, number> = {
  south: 0,
  west: -Math.PI / 2,
  north: Math.PI,
  east: Math.PI / 2,
};

const CENTER = CONFIG.boardSize / 2;

export function rotateVec(v: Vec, angle: number): Vec {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

function about(p: Vec, angle: number): Vec {
  const r = rotateVec({ x: p.x - CENTER, y: p.y - CENTER }, angle);
  return { x: r.x + CENTER, y: r.y + CENTER };
}

/** Board point -> the same point seen from `side`. */
export const toFrame = (side: BoardSide, p: Vec): Vec => about(p, SIDE_ANGLE[side]);
/** Point seen from `side` -> board point. */
export const fromFrame = (side: BoardSide, p: Vec): Vec => about(p, -SIDE_ANGLE[side]);
export const vecFromFrame = (side: BoardSide, v: Vec): Vec => rotateVec(v, -SIDE_ANGLE[side]);

export const clampBaseline = (x: number): number =>
  Math.max(CONFIG.baselineMinX, Math.min(CONFIG.baselineMaxX, x));
