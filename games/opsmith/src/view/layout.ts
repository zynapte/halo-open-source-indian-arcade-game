import { inside, type Op, type Rect, type View } from '@halo/game-utils';

export interface Layout {
  header: Rect;
  targetLabel: { x: number; y: number };
  targetNumber: { x: number; y: number };
  numbers: Rect[];
  /** The gap between number i and i + 1. */
  gaps: Rect[];
  keys: { op: Op; rect: Rect }[];
  hint: Rect;
}

const SIDE = 16;
const GAP = 12;
const GAP_SHARE = 0.8;
const BOX_MAX = 64;
const KEY_MAX = 74;
const HINT_W = 150;
const HINT_H = 46;

export function computeLayout(view: View, count: number, ops: readonly Op[]): Layout {
  const avail = view.bottom - view.top;
  const inner = view.width - SIDE * 2;
  const size = Math.min(BOX_MAX, inner / (count + GAP_SHARE * (count - 1)));
  const gapW = size * GAP_SHARE;
  const left = (view.width - (size * count + gapW * (count - 1))) / 2;
  const y = view.top + avail * 0.4;
  const numbers = Array.from({ length: count }, (_, i) => ({
    x: left + i * (size + gapW),
    y,
    w: size,
    h: size,
  }));
  const gaps = Array.from({ length: Math.max(0, count - 1) }, (_, i) => ({
    x: left + i * (size + gapW) + size,
    y: y + (size - gapW) / 2,
    w: gapW,
    h: gapW,
  }));
  const key = Math.min(KEY_MAX, (inner - GAP * (ops.length - 1)) / ops.length);
  const keysLeft = (view.width - (key * ops.length + GAP * (ops.length - 1))) / 2;
  const keyTop = view.top + avail * 0.62;
  const keys = ops.map((op, i) => ({
    op,
    rect: { x: keysLeft + i * (key + GAP), y: keyTop, w: key, h: key },
  }));
  return {
    header: { x: SIDE, y: view.top, w: inner, h: 48 },
    targetLabel: { x: view.width / 2, y: view.top + avail * 0.12 },
    targetNumber: { x: view.width / 2, y: view.top + avail * 0.24 },
    numbers,
    gaps,
    keys,
    hint: { x: (view.width - HINT_W) / 2, y: view.bottom - HINT_H, w: HINT_W, h: HINT_H },
  };
}

export const gapAt = (layout: Layout, x: number, y: number): number =>
  layout.gaps.findIndex((r) => inside(r, { x, y }));

export const keyAt = (layout: Layout, x: number, y: number): Op | null =>
  layout.keys.find((k) => inside(k.rect, { x, y }))?.op ?? null;
