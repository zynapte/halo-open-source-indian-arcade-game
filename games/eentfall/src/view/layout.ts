export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Layout {
  cell: number;
  board: Rect;
  hold: Rect;
  next: Rect;
  stats: Rect;
  width: number;
  height: number;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const TOP_INSET = 64;
const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
const STRIP_H = 78;
const HOLD_W = 66;
const NEXT_W = 128;
const GAP = 8;
const MARGIN = 10;
const MIN_CELL = 12;
const VISIBLE_ROWS = 20;
const COLS = 10;

/**
 * The whole screen is the play surface: a strip with Hold, the stats and the next pieces on top, and a
 * board as large as the screen allows below it. There are no on-screen buttons; the board is driven by touch.
 */
export function computeLayout(width: number, height: number, insets: Insets = NO_INSETS): Layout {
  const top = TOP_INSET + insets.top;
  const availableH = height - top - STRIP_H - GAP - insets.bottom - MARGIN;
  const availableW = width - 2 * MARGIN;
  const cell = Math.max(
    MIN_CELL,
    Math.floor(Math.min(availableH / VISIBLE_ROWS, availableW / COLS)),
  );
  const boardW = cell * COLS;
  const boardH = cell * VISIBLE_ROWS;
  const x = Math.floor((width - boardW) / 2);
  const y = top + STRIP_H + GAP + Math.max(0, Math.floor((availableH - boardH) / 2));
  const statsW = Math.max(60, boardW - HOLD_W - NEXT_W - GAP * 2);
  return {
    cell,
    width,
    height,
    board: { x, y, w: boardW, h: boardH },
    hold: { x, y: top, w: HOLD_W, h: STRIP_H },
    stats: { x: x + HOLD_W + GAP, y: top, w: statsW, h: STRIP_H },
    next: { x: x + boardW - NEXT_W, y: top, w: NEXT_W, h: STRIP_H },
  };
}

/** Title band at the top of a panel, and how many upcoming pieces fit in the Next strip. */
export const PREVIEW = { title: 18, count: 3 };
