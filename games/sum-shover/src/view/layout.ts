import type { Point } from '../logic/types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BoardLayout {
  canvasWidth: number;
  canvasHeight: number;
  boardX: number;
  boardY: number;
  boardWidth: number;
  boardHeight: number;
  tileSize: number;
  hudRect: Rect;
  hintRect: Rect;
  undoBtn: Rect;
  restartBtn: Rect;
}

export interface LayoutRequest {
  canvasWidth: number;
  canvasHeight: number;
  top?: number;
  bottom?: number;
  cols: number;
  rows: number;
}

const SIDE = 12;
const HUD_H = 60;
const BAR_H = 52;
const BTN = 48;
const GAP = 10;
const FRAME = 6;
const MAX_TILE = 96;

/** Full-screen layout: a slim HUD on top, a slim control bar below and the board using everything between. */
export function computeBoardLayout(req: LayoutRequest): BoardLayout {
  const cols = Math.max(1, req.cols);
  const rows = Math.max(1, req.rows);
  const top = req.top ?? 64;
  const bottom = req.bottom ?? req.canvasHeight - 16;

  const hudRect: Rect = { x: SIDE, y: top + 4, w: req.canvasWidth - SIDE * 2, h: HUD_H };
  const barY = bottom - BAR_H;
  const undoBtn: Rect = { x: SIDE, y: barY + (BAR_H - BTN) / 2, w: BTN, h: BTN };
  const restartBtn: Rect = { ...undoBtn, x: req.canvasWidth - SIDE - BTN };
  const hintRect: Rect = {
    x: undoBtn.x + BTN + GAP,
    y: barY + (BAR_H - 38) / 2,
    w: restartBtn.x - undoBtn.x - BTN - GAP * 2,
    h: 38,
  };

  const playTop = hudRect.y + HUD_H + GAP;
  const availH = Math.max(100, barY - GAP - playTop);
  const availW = Math.max(100, req.canvasWidth - SIDE * 2);
  const tileSize = Math.floor(
    Math.min(MAX_TILE, (availW - FRAME * 2) / cols, (availH - FRAME * 2) / rows),
  );

  return {
    canvasWidth: req.canvasWidth,
    canvasHeight: req.canvasHeight,
    boardX: Math.floor((req.canvasWidth - tileSize * cols) / 2),
    boardY: Math.floor(playTop + (availH - tileSize * rows) / 2),
    boardWidth: tileSize * cols,
    boardHeight: tileSize * rows,
    tileSize,
    hudRect,
    hintRect,
    undoBtn,
    restartBtn,
  };
}

/** Centre of a board cell in canvas coordinates. */
export function cellCenter(layout: BoardLayout, cell: Point): Point {
  return {
    x: layout.boardX + (cell.x + 0.5) * layout.tileSize,
    y: layout.boardY + (cell.y + 0.5) * layout.tileSize,
  };
}

export function boardCenter(layout: BoardLayout): Point {
  return { x: layout.boardX + layout.boardWidth / 2, y: layout.boardY + layout.boardHeight / 2 };
}
