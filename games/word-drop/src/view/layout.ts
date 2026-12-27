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
  stats: Rect[];
  hold: Rect;
  next: Rect;
  hintButton: Rect;
}

const SHELL_HUD = 64;
const STAT_H = 50;
const DOCK_H = 62;
const SIDE = 14;
const GAP = 8;
const BOTTOM_PAD = 12;
const BOX = 62;
const MAX_CELL = 48;
const MIN_CELL = 22;

/**
 * Stats and a dock (Hold, Next letters, Hint) across the top, then a board as large as the screen allows.
 * There are no buttons below the board: the whole screen is the control.
 */
export function computeLayout(width: number, height: number, insets?: Insets): Layout {
  const top = SHELL_HUD + (insets?.top ?? 0);
  const inner = width - SIDE * 2;
  const panelW = Math.floor((inner - GAP * 2) / 3);
  const stats = [0, 1, 2].map((i) => ({
    x: SIDE + (panelW + GAP) * i,
    y: top,
    w: panelW,
    h: STAT_H,
  }));
  const dockY = top + STAT_H + GAP;
  const boardTop = dockY + DOCK_H + GAP;
  const availH = height - boardTop - BOTTOM_PAD - (insets?.bottom ?? 0);
  const byWidth = Math.floor(inner / CONFIG.cols);
  const byHeight = Math.floor(availH / CONFIG.rows);
  const cell = Math.max(MIN_CELL, Math.min(byWidth, byHeight, MAX_CELL));
  const boardW = cell * CONFIG.cols;
  const boardX = Math.floor((width - boardW) / 2);
  return {
    width,
    height,
    cell,
    board: { x: boardX, y: boardTop, w: boardW, h: cell * CONFIG.rows },
    stats,
    hold: { x: SIDE, y: dockY, w: BOX, h: DOCK_H },
    next: { x: SIDE + BOX + GAP, y: dockY, w: inner - BOX * 2 - GAP * 2, h: DOCK_H },
    hintButton: { x: width - SIDE - BOX, y: dockY, w: BOX, h: DOCK_H },
  };
}

/** Board column under a screen x, clamped to the board. */
export function columnAt(layout: Layout, x: number): number {
  const col = Math.floor((x - layout.board.x) / layout.cell);
  return Math.min(CONFIG.cols - 1, Math.max(0, col));
}
