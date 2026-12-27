import { CONFIG } from '../config';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Layout {
  width: number;
  height: number;
  cell: number;
  board: Rect;
  hud: Rect;
  legend: Rect;
  hint: Rect;
}

const TOP_INSET = 64;
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
const HUD_HEIGHT = 96;
const LEGEND_HEIGHT = 64;
const HINT_WIDTH = 92;
const SIDE_MARGIN = 16;
const GAP = 12;
const MIN_CELL = 28;

/** Header (level, taps, goal) above a cols x rows board with the rule legend underneath. */
export function computeLayout(width: number, height: number, insets: Insets = NO_INSETS): Layout {
  const top = TOP_INSET + insets.top;
  const availableH = height - top - HUD_HEIGHT - LEGEND_HEIGHT - GAP * 2 - insets.bottom;
  const availableW = width - SIDE_MARGIN * 2;
  const cell = Math.max(
    MIN_CELL,
    Math.floor(Math.min(availableW / CONFIG.cols, availableH / CONFIG.rows)),
  );
  const boardW = cell * CONFIG.cols;
  const boardH = cell * CONFIG.rows;
  const x = Math.floor((width - boardW) / 2);
  const hud: Rect = { x: SIDE_MARGIN, y: top, w: width - SIDE_MARGIN * 2, h: HUD_HEIGHT };
  const board: Rect = { x, y: hud.y + HUD_HEIGHT + GAP, w: boardW, h: boardH };
  const rowY = board.y + boardH + GAP;
  const legend: Rect = { x: SIDE_MARGIN, y: rowY, w: hud.w - HINT_WIDTH - GAP, h: LEGEND_HEIGHT };
  const hint: Rect = { x: SIDE_MARGIN + legend.w + GAP, y: rowY, w: HINT_WIDTH, h: LEGEND_HEIGHT };
  return { width, height, cell, board, hud, legend, hint };
}

/** Board cell under a canvas point, or null when outside the board. */
export function cellAt(layout: Layout, px: number, py: number): { x: number; y: number } | null {
  const { board, cell } = layout;
  const x = Math.floor((px - board.x) / cell);
  const y = Math.floor((py - board.y) / cell);
  const inside = x >= 0 && x < CONFIG.cols && y >= 0 && y < CONFIG.rows;
  return inside ? { x, y } : null;
}
