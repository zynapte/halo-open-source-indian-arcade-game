import { CONFIG } from '../config';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Layout {
  width: number;
  height: number;
  cell: number;
  board: Rect;
  hud: Rect;
}

const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
const SHELL_HUD = 64;
const HUD_HEIGHT = 84;
const SIDE = 16;
const GAP = 10;
const BOTTOM_PAD = 12;
const MIN_CELL = 28;

/** Header (level, target, next pieces) above a board that fills the rest of the screen; touch only, no buttons. */
export function computeLayout(width: number, height: number, insets: Insets = NO_INSETS): Layout {
  const top = SHELL_HUD + insets.top;
  const availH = height - top - HUD_HEIGHT - GAP - BOTTOM_PAD - insets.bottom;
  const availW = width - SIDE * 2;
  const cell = Math.max(MIN_CELL, Math.floor(Math.min(availW / CONFIG.cols, availH / CONFIG.rows)));
  const boardW = cell * CONFIG.cols;
  const x = Math.floor((width - boardW) / 2);
  return {
    width,
    height,
    cell,
    hud: { x, y: top, w: boardW, h: HUD_HEIGHT },
    board: {
      x,
      y: top + HUD_HEIGHT + GAP + Math.max(0, Math.floor((availH - cell * CONFIG.rows) / 2)),
      w: boardW,
      h: cell * CONFIG.rows,
    },
  };
}

/** Pixel centre of a (possibly fractional) board cell. */
export function centerOf(layout: Layout, col: number, row: number): { x: number; y: number } {
  return {
    x: layout.board.x + (col + 0.5) * layout.cell,
    y: layout.board.y + (row + 0.5) * layout.cell,
  };
}
