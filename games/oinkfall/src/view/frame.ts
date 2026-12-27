import type { View } from '@halo/game-utils';
import { CONFIG } from '../config';

/** Maps world units (x right, y down, origin at the top-left of the canvas) to screen pixels. */
export interface Frame {
  k: number;
  view: View;
}

export const frameFor = (view: View): Frame => ({ k: view.width / CONFIG.width, view });

export const sx = (f: Frame, x: number): number => x * f.k;
export const sy = (f: Frame, y: number): number => y * f.k;

/** World y of the ground the piggy bank stands on. */
export const groundY = (view: View): number => (view.bottom - 6) / (view.width / CONFIG.width);

/** Screen x in px to a world x. */
export const worldX = (view: View, px: number): number => px / (view.width / CONFIG.width);
