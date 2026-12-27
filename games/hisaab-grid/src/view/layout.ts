import { inside, type Rect, type View } from '@halo/game-utils';

export interface Layout {
  header: Rect;
  /** One rectangle per grid cell (row * size + column). */
  cells: Rect[];
  /** One spot per tile (by tile id); a tile that is placed leaves its spot empty. */
  tray: Rect[];
  hint: Rect;
}

const SIDE = 12;
const GAP = 10;
const HEADER_H = 48;
const PER_ROW = 5;
const TILE_MAX = 56;
const CELL_MAX = 62;
const HINT_W = 150;
const HINT_H = 46;
const SPACING = 20;

export function computeLayout(view: View, size: number, tiles: number): Layout {
  const inner = view.width - SIDE * 2;
  const perRow = Math.min(PER_ROW, Math.max(1, tiles));
  const t = Math.min(TILE_MAX, (inner - GAP * (perRow - 1)) / perRow);
  const rows = Math.ceil(tiles / perRow);
  const trayH = rows * (t + GAP);
  const room = view.bottom - view.top - HEADER_H - trayH - HINT_H - SPACING * 3;
  const cell = Math.max(24, Math.min(CELL_MAX, inner / size, room / size));
  const gridX = (view.width - cell * size) / 2;
  const gridY = view.top + HEADER_H + SPACING;
  const cells = Array.from({ length: size * size }, (_, i) => ({
    x: gridX + (i % size) * cell,
    y: gridY + Math.floor(i / size) * cell,
    w: cell,
    h: cell,
  }));
  const trayTop = gridY + cell * size + SPACING;
  const tray = Array.from({ length: tiles }, (_, i) => {
    const inRow = Math.min(perRow, tiles - Math.floor(i / perRow) * perRow);
    const start = (view.width - (t * inRow + GAP * (inRow - 1))) / 2;
    return {
      x: start + (i % perRow) * (t + GAP),
      y: trayTop + Math.floor(i / perRow) * (t + GAP),
      w: t,
      h: t,
    };
  });
  return {
    header: { x: SIDE, y: view.top, w: inner, h: HEADER_H },
    cells,
    tray,
    hint: { x: (view.width - HINT_W) / 2, y: view.bottom - HINT_H, w: HINT_W, h: HINT_H },
  };
}

export const cellAt = (layout: Layout, x: number, y: number): number =>
  layout.cells.findIndex((r) => inside(r, { x, y }));

export const tileAt = (layout: Layout, x: number, y: number): number =>
  layout.tray.findIndex((r) => inside(r, { x, y }));
