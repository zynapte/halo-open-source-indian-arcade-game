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
  tile: number;
  gap: number;
  board: Rect;
  status: Rect;
  spawnBar: Rect;
  strip: Rect;
  sum: Rect;
  clear: Rect;
  hint: Rect;
  pop: Rect;
}

const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
const SHELL_HUD = 64;
const STATUS_H = 22;
const BAR_H = 6;
const STRIP_H = 22;
const SUM_H = 44;
const BUTTON_H = 54;
const SIDE = 16;
const GAP = 8;
const SECTION_GAP = 10;
const CLEAR_W = 64;
const HINT_W = 84;
const MIN_TILE = 30;

/** Status line, spawn bar and sum badge on top; board in the middle; Clear / Hint / Pop below. */
export function computeLayout(width: number, height: number, insets: Insets = NO_INSETS): Layout {
  const top = SHELL_HUD + insets.top;
  const headerH = STATUS_H + BAR_H + STRIP_H + SUM_H + SECTION_GAP * 2;
  const footerH = BUTTON_H + SECTION_GAP + SIDE + insets.bottom;
  const availW = width - SIDE * 2;
  const availH = height - top - headerH - footerH - SECTION_GAP;
  const byWidth = (availW - GAP * (CONFIG.cols - 1)) / CONFIG.cols;
  const byHeight = (availH - GAP * (CONFIG.rows - 1)) / CONFIG.rows;
  const tile = Math.max(MIN_TILE, Math.floor(Math.min(byWidth, byHeight)));
  const boardW = tile * CONFIG.cols + GAP * (CONFIG.cols - 1);
  const boardH = tile * CONFIG.rows + GAP * (CONFIG.rows - 1);
  const x = Math.floor((width - boardW) / 2);
  const board: Rect = { x, y: top + headerH + SECTION_GAP, w: boardW, h: boardH };
  const buttonY = board.y + boardH + SECTION_GAP;
  return {
    width,
    height,
    tile,
    gap: GAP,
    board,
    status: { x, y: top, w: boardW, h: STATUS_H },
    spawnBar: { x, y: top + STATUS_H, w: boardW, h: BAR_H },
    strip: { x, y: top + STATUS_H + BAR_H + 6, w: boardW, h: STRIP_H },
    sum: { x, y: top + STATUS_H + BAR_H + STRIP_H + SECTION_GAP, w: boardW, h: SUM_H },
    clear: { x, y: buttonY, w: CLEAR_W, h: BUTTON_H },
    hint: { x: x + CLEAR_W + GAP, y: buttonY, w: HINT_W, h: BUTTON_H },
    pop: {
      x: x + CLEAR_W + HINT_W + GAP * 2,
      y: buttonY,
      w: boardW - CLEAR_W - HINT_W - GAP * 2,
      h: BUTTON_H,
    },
  };
}

/** Board cell under a canvas point (gaps count as a miss). */
export function cellAt(
  layout: Layout,
  px: number,
  py: number,
): { row: number; col: number } | null {
  const step = layout.tile + layout.gap;
  const col = Math.floor((px - layout.board.x) / step);
  const row = Math.floor((py - layout.board.y) / step);
  const withinTile =
    (px - layout.board.x) % step <= layout.tile && (py - layout.board.y) % step <= layout.tile;
  const valid = col >= 0 && col < CONFIG.cols && row >= 0 && row < CONFIG.rows;
  return valid && withinTile ? { row, col } : null;
}

/** Pixel centre of a (possibly fractional) cell. */
export function centerOf(layout: Layout, col: number, row: number): { x: number; y: number } {
  const step = layout.tile + layout.gap;
  return {
    x: layout.board.x + col * step + layout.tile / 2,
    y: layout.board.y + row * step + layout.tile / 2,
  };
}
