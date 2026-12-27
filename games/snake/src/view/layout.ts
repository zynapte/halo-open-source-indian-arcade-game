import type { Rect, View } from '@halo/game-utils';
import { CONFIG } from '../config';

const SIDE_PAD = 8;
const HEADER_H = 46;
const BOTTOM_PAD = 6;

export interface Layout {
  board: Rect;
  cell: number;
  rows: number;
  header: Rect;
}

/** A 16-column board sized to the screen width, as many rows as fit below the header: no wasted screen. */
export function computeLayout(view: View): Layout {
  const cell = Math.floor((view.width - SIDE_PAD * 2) / CONFIG.cols);
  const free = view.bottom - view.top - HEADER_H - BOTTOM_PAD;
  const rows = Math.max(CONFIG.minRows, Math.min(CONFIG.maxRows, Math.floor(free / cell)));
  const w = cell * CONFIG.cols;
  const board = { x: Math.floor((view.width - w) / 2), y: view.top + HEADER_H, w, h: cell * rows };
  return { board, cell, rows, header: { x: board.x, y: view.top, w, h: HEADER_H } };
}

/** Centre of a grid cell in px. */
export const centreOf = (
  layout: Layout,
  c: { x: number; y: number },
): { x: number; y: number } => ({
  x: layout.board.x + (c.x + 0.5) * layout.cell,
  y: layout.board.y + (c.y + 0.5) * layout.cell,
});
