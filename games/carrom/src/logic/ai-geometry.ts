import { CONFIG } from '../config';
import type { Vec } from './frame';

export interface Body extends Vec {
  id: number;
  r: number;
  kind: 'queen' | 'white' | 'black';
}

export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);

export function unit(from: Vec, to: Vec): Vec {
  const d = dist(from, to) || 1;
  return { x: (to.x - from.x) / d, y: (to.y - from.y) / d };
}

function distToSegment(p: Vec, a: Vec, b: Vec): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len2 = abx * abx + aby * aby || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2));
  return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
}

/** True when a disc of radius `r` can slide from `a` to `b` without touching any body except `skip`. */
export function pathClear(
  seg: { from: Vec; to: Vec },
  r: number,
  bodies: readonly Body[],
  skip: number,
): boolean {
  return bodies.every((o) => o.id === skip || distToSegment(o, seg.from, seg.to) > r + o.r - 0.5);
}

export function insidePlayArea(p: Vec, r: number): boolean {
  const min = CONFIG.frameThickness + r;
  const max = CONFIG.boardSize - CONFIG.frameThickness - r;
  return p.x >= min && p.x <= max && p.y >= min && p.y <= max;
}

export const rotate = (v: Vec, angle: number): Vec => ({
  x: v.x * Math.cos(angle) - v.y * Math.sin(angle),
  y: v.x * Math.sin(angle) + v.y * Math.cos(angle),
});
