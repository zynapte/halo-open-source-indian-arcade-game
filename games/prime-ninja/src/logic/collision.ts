import type { Point } from '@halo/game-utils';

/** Check if the line segment from p1 to p2 intersects the circle at center with radius r. */
export function segmentIntersectsCircle(
  p1: Point,
  p2: Point,
  center: Point,
  radius: number,
): boolean {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const lenSq = dx * dx + dy * dy;

  if (lenSq < 0.0001) {
    const distSq = (center.x - p1.x) ** 2 + (center.y - p1.y) ** 2;
    return distSq <= radius * radius;
  }

  const fx = center.x - p1.x;
  const fy = center.y - p1.y;
  const t = Math.max(0, Math.min(1, (fx * dx + fy * dy) / lenSq));

  const projX = p1.x + t * dx;
  const projY = p1.y + t * dy;
  const distSq = (center.x - projX) ** 2 + (center.y - projY) ** 2;

  return distSq <= radius * radius;
}

/** Compute the angle in radians of the slice line from p1 to p2. */
export function sliceAngle(p1: Point, p2: Point): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  if (Math.hypot(dx, dy) < 0.001) return 0;
  return Math.atan2(dy, dx);
}
