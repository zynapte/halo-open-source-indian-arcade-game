import type { Point, View } from '@halo/game-utils';
import { CONFIG } from '../config';

export interface ViewportTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function computeViewport(view: View): ViewportTransform {
  const availW = view.width;
  const scale = availW / CONFIG.viewWidth;
  return { scale, offsetX: 0, offsetY: view.top };
}

/** Field height that fills the space under the shell bar at the width-fitted scale. */
export function fieldHeightFor(view: View): number {
  const scale = view.width / CONFIG.viewWidth;
  return Math.max(560, Math.round((view.bottom - view.top) / scale));
}

export function toVirtualPoint(at: Point, view: View): Point {
  const { scale, offsetX, offsetY } = computeViewport(view);
  return {
    x: (at.x - offsetX) / scale,
    y: (at.y - offsetY) / scale,
  };
}
