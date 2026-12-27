import { inside, type Rect, type View } from '@halo/game-utils';

export interface Layout {
  header: Rect;
  targetLabel: { x: number; y: number };
  targetNumber: { x: number; y: number };
  /** One box per number in the equation, left to right. */
  boxes: Rect[];
  /** Where each operator sits (between box i and i + 1). */
  ops: { x: number; y: number }[];
  /** One spot per tile (by tile id); a tile that is placed leaves its spot empty. */
  tray: Rect[];
  hint: Rect;
}

const SIDE = 16;
const GAP = 12;
const OP_SHARE = 0.45;
const BOX_MAX = 64;
const TILE_MAX = 76;
const PER_ROW = 4;
const HINT_W = 150;
const HINT_H = 46;

function trayRects(area: { width: number; inner: number; top: number }, tiles: number): Rect[] {
  const perRow = Math.min(PER_ROW, Math.max(1, tiles));
  const t = Math.min(TILE_MAX, (area.inner - GAP * (perRow - 1)) / perRow);
  return Array.from({ length: tiles }, (_, i) => {
    const inRow = Math.min(perRow, tiles - Math.floor(i / perRow) * perRow);
    const start = (area.width - (t * inRow + GAP * (inRow - 1))) / 2;
    return {
      x: start + (i % perRow) * (t + GAP),
      y: area.top + Math.floor(i / perRow) * (t + GAP),
      w: t,
      h: t,
    };
  });
}

export function computeLayout(view: View, terms: number, tiles: number): Layout {
  const avail = view.bottom - view.top;
  const inner = view.width - SIDE * 2;
  const size = Math.min(BOX_MAX, inner / (terms + OP_SHARE * (terms - 1)));
  const opW = size * OP_SHARE;
  const rowW = size * terms + opW * (terms - 1);
  const eqY = view.top + avail * 0.4;
  const left = (view.width - rowW) / 2;
  const boxes = Array.from({ length: terms }, (_, i) => ({
    x: left + i * (size + opW),
    y: eqY,
    w: size,
    h: size,
  }));
  const ops = Array.from({ length: Math.max(0, terms - 1) }, (_, i) => ({
    x: left + i * (size + opW) + size + opW / 2,
    y: eqY + size / 2,
  }));
  const tray = trayRects({ width: view.width, inner, top: view.top + avail * 0.6 }, tiles);
  return {
    header: { x: SIDE, y: view.top, w: inner, h: 48 },
    targetLabel: { x: view.width / 2, y: view.top + avail * 0.12 },
    targetNumber: { x: view.width / 2, y: view.top + avail * 0.24 },
    boxes,
    ops,
    tray,
    hint: { x: (view.width - HINT_W) / 2, y: view.bottom - HINT_H, w: HINT_W, h: HINT_H },
  };
}

/** The blank (counting only blanks, in order) under a point, or -1. `slots` tells which boxes are blanks. */
export function blankAt(
  layout: Layout,
  slots: readonly (number | null)[],
  x: number,
  y: number,
): number {
  let blank = 0;
  for (let i = 0; i < layout.boxes.length; i += 1) {
    if (slots[i] !== null) continue;
    if (inside(layout.boxes[i] as Rect, { x, y })) return blank;
    blank += 1;
  }
  return -1;
}

export function tileAt(layout: Layout, x: number, y: number): number {
  return layout.tray.findIndex((r) => inside(r, { x, y }));
}
