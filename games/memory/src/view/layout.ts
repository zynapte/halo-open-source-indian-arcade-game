import type { Rect, View } from '@halo/game-utils';
import { CONFIG } from '../config';

const SIDE = 12;
const GAP = 10;
const HEADER_H = 74;
const MAX_ASPECT = 1.45;
const MIN_ASPECT = 1;

export interface Layout {
  header: Rect;
  cards: Rect[];
}

interface Fit {
  cols: number;
  w: number;
  h: number;
}

/** Try every column count that divides the cards evenly and keep the one with the biggest cards. */
function bestFit(count: number, availW: number, availH: number): Fit {
  let best: Fit = { cols: CONFIG.maxCols, w: 1, h: 1 };
  for (let cols = CONFIG.minCols; cols <= CONFIG.maxCols; cols += 1) {
    if (count % cols !== 0) continue;
    const rows = count / cols;
    const w = (availW - GAP * (cols - 1)) / cols;
    const h = Math.min(w * MAX_ASPECT, (availH - GAP * (rows - 1)) / rows);
    const cardW = Math.min(w, h / MIN_ASPECT);
    if (cardW * h > best.w * best.h) best = { cols, w: cardW, h };
  }
  return best;
}

/** Cards fill the space under the header: the grid shape is chosen so the cards come out as large as possible. */
export function computeLayout(view: View, count: number): Layout {
  const availW = view.width - SIDE * 2;
  const availH = view.bottom - view.top - HEADER_H - SIDE;
  const { cols, w, h } = bestFit(count, availW, availH);
  const rows = Math.ceil(count / cols);
  const gridW = w * cols + GAP * (cols - 1);
  const left = SIDE + (availW - gridW) / 2;
  const top = view.top + HEADER_H + Math.max(0, (availH - (h * rows + GAP * (rows - 1))) / 2);
  const cards = Array.from({ length: count }, (_, i) => ({
    x: left + (i % cols) * (w + GAP),
    y: top + Math.floor(i / cols) * (h + GAP),
    w,
    h,
  }));
  return { header: { x: SIDE, y: view.top, w: availW, h: HEADER_H }, cards };
}

export function cardAt(layout: Layout, x: number, y: number): number {
  return layout.cards.findIndex((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
}
