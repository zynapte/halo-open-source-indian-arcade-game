import type { View } from '@halo/game-utils';
import { CONFIG } from '../config';

/** Maps world units (x right, y up, origin at the start platform) to screen pixels. */
export interface Frame {
  k: number;
  /** Screen height in px. */
  height: number;
  camY: number;
}

export function frameFor(view: View, camY: number): Frame {
  return { k: view.width / CONFIG.width, height: view.height, camY };
}

export const sx = (f: Frame, x: number): number => x * f.k;
export const sy = (f: Frame, y: number): number => f.height - (y - f.camY) * f.k;

/** World units visible from bottom to top of the screen. */
export const viewHeight = (view: View): number => view.height / (view.width / CONFIG.width);

/** Screen x in px to a world x. */
export const worldX = (view: View, px: number): number => px / (view.width / CONFIG.width);
