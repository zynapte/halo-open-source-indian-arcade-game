import type { Point, Rect, View } from '@halo/game-utils';
import { CONFIG } from '../config';
import { idx } from '../logic/board';

const HEADER_H = 64;
const SIDE_PAD = 12;

export interface Layout {
  board: Rect;
  cell: number;
  header: Rect;
  /** Row of goal chips under the header (zero height outside the journey). */
  goals: Rect;
}

const GOALS_H = 44;

export function computeLayout(view: View, withGoals = false): Layout {
  const goalsH = withGoals ? GOALS_H : 0;
  const availH = view.bottom - view.top - HEADER_H - goalsH;
  const side = Math.max(120, Math.min(view.width - SIDE_PAD * 2, availH));
  const cell = side / CONFIG.cols;
  const board = {
    x: (view.width - side) / 2,
    y: view.top + HEADER_H + goalsH + Math.max(0, (availH - side) * 0.35),
    w: side,
    h: cell * CONFIG.rows,
  };
  const header = { x: board.x, y: view.top, w: side, h: HEADER_H };
  return { board, cell, header, goals: { x: board.x, y: view.top + HEADER_H, w: side, h: goalsH } };
}

export function cellCenter(layout: Layout, index: number): Point {
  const col = index % CONFIG.cols;
  const row = Math.floor(index / CONFIG.cols);
  return {
    x: layout.board.x + (col + 0.5) * layout.cell,
    y: layout.board.y + (row + 0.5) * layout.cell,
  };
}

const SWIPE_MIN = 0.35;

/** The two cells a swipe from `from` to `to` should swap, or null for a too-short or off-board swipe. */
export function swipeTarget(layout: Layout, from: Point, to: Point): [number, number] | null {
  const start = cellAt(layout, from);
  if (start === null) return null;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < layout.cell * SWIPE_MIN) return null;
  const horizontal = Math.abs(dx) > Math.abs(dy);
  const col = (start % CONFIG.cols) + (horizontal ? Math.sign(dx) : 0);
  const row = Math.floor(start / CONFIG.cols) + (horizontal ? 0 : Math.sign(dy));
  if (col < 0 || col >= CONFIG.cols || row < 0 || row >= CONFIG.rows) return null;
  return [start, idx(col, row)];
}

/** Board index under a point, or null outside the board. */
export function cellAt(layout: Layout, p: Point): number | null {
  const col = Math.floor((p.x - layout.board.x) / layout.cell);
  const row = Math.floor((p.y - layout.board.y) / layout.cell);
  if (col < 0 || col >= CONFIG.cols || row < 0 || row >= CONFIG.rows) return null;
  return idx(col, row);
}
