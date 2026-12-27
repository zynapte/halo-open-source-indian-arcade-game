import { CONFIG } from '../config';
import type { Vec } from './frame';
import type { CarromPiece } from './physics';

export interface AimPreview {
  /** Where the striker stops (centre) on its first contact or wall. */
  end: Vec;
  /** The coin it will hit first, if any, and the direction that coin will fly. */
  target: CarromPiece | null;
  push: Vec | null;
}

/** Distance along a unit ray to the circle (centre `c`, radius `r`), or null when it misses. */
function rayCircle(o: Vec, d: Vec, c: Vec, r: number): number | null {
  const mx = c.x - o.x;
  const my = c.y - o.y;
  const along = mx * d.x + my * d.y;
  if (along <= 0) return null;
  const off2 = mx * mx + my * my - along * along;
  if (off2 > r * r) return null;
  return along - Math.sqrt(r * r - off2);
}

function wallDistance(o: Vec, d: Vec, r: number): number {
  const min = CONFIG.frameThickness + r;
  const max = CONFIG.boardSize - CONFIG.frameThickness - r;
  const tx = d.x > 0 ? (max - o.x) / d.x : d.x < 0 ? (min - o.x) / d.x : Infinity;
  const ty = d.y > 0 ? (max - o.y) / d.y : d.y < 0 ? (min - o.y) / d.y : Infinity;
  return Math.max(0, Math.min(tx, ty));
}

/** Straight-line preview of a shot: first coin hit (with where it will go) or the first wall. */
export function previewShot(
  striker: CarromPiece,
  dir: Vec,
  pieces: readonly CarromPiece[],
): AimPreview {
  let best = wallDistance(striker, dir, striker.radius);
  let target: CarromPiece | null = null;
  for (const p of pieces) {
    if (p.pocketed || p.id === striker.id) continue;
    const t = rayCircle(striker, dir, p, p.radius + striker.radius);
    if (t !== null && t < best) {
      best = t;
      target = p;
    }
  }
  const end = { x: striker.x + dir.x * best, y: striker.y + dir.y * best };
  if (!target) return { end, target: null, push: null };
  const dx = target.x - end.x;
  const dy = target.y - end.y;
  const len = Math.hypot(dx, dy) || 1;
  return { end, target, push: { x: dx / len, y: dy / len } };
}
