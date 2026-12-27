import type { Point, View } from '@halo/game-utils';
import { TIMING } from '../config';
import type { Cell } from '../logic/types';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export type ButtonId = 'hint' | 'guide' | 'undo' | 'reset';

export interface ButtonRect extends Rect {
  readonly id: ButtonId;
  readonly label: string;
}

export interface BoardLayout {
  readonly boardX: number;
  readonly boardY: number;
  readonly boardW: number;
  readonly boardH: number;
  readonly cellSize: number;
  readonly padding: number;
  readonly rows: number;
  readonly cols: number;
}

export interface SceneLayout {
  readonly hudRect: Rect;
  readonly board: BoardLayout;
  readonly buttons: readonly ButtonRect[];
}

function computeBoardMetrics(params: {
  readonly safeTop: number;
  readonly safeBottom: number;
  readonly width: number;
  readonly rows: number;
  readonly cols: number;
}): BoardLayout {
  const sideMargin = 18;
  const boardPad = 8;
  const maxW = Math.max(120, params.width - sideMargin * 2 - boardPad * 2);
  const maxH = Math.max(120, params.safeBottom - params.safeTop - boardPad * 2);
  const rawCell = Math.floor(Math.min(maxW / params.cols, maxH / params.rows));
  const cellSize = Math.max(24, Math.min(88, rawCell));
  const innerW = cellSize * params.cols;
  const innerH = cellSize * params.rows;
  const boardW = innerW + boardPad * 2;
  const boardH = innerH + boardPad * 2;
  const boardX = Math.round((params.width - boardW) / 2);
  const availH = params.safeBottom - params.safeTop;
  const boardY = Math.round(params.safeTop + (availH - boardH) / 2);
  return {
    boardX,
    boardY,
    boardW,
    boardH,
    cellSize,
    padding: boardPad,
    rows: params.rows,
    cols: params.cols,
  };
}

function buildBottomDock(view: View): readonly ButtonRect[] {
  const dockW = Math.min(540, Math.max(280, view.width - 24));
  const startX = Math.round((view.width - dockW) / 2);
  const btnSize = TIMING.buttonSize;
  const gap = 10;
  const btnY = Math.round(view.bottom - TIMING.bottomMargin - btnSize);

  const undoRect: ButtonRect = {
    id: 'undo',
    label: 'Undo',
    x: startX,
    y: btnY,
    w: btnSize,
    h: btnSize,
  };
  const resetRect: ButtonRect = {
    id: 'reset',
    label: 'Reset',
    x: startX + dockW - btnSize,
    y: btnY,
    w: btnSize,
    h: btnSize,
  };

  const hintX = startX + btnSize + gap;
  const hintW = dockW - (btnSize + gap) * 2;
  const hintH = 38;
  const hintY = btnY + Math.round((btnSize - hintH) / 2);
  const hintRect: ButtonRect = {
    id: 'hint',
    label: 'Hint',
    x: hintX,
    y: hintY,
    w: hintW,
    h: hintH,
  };

  return [undoRect, hintRect, resetRect];
}

export function computeSceneLayout(view: View, rows: number, cols: number): SceneLayout {
  const hudW = Math.min(540, Math.max(260, view.width - 24));
  const hudX = Math.round((view.width - hudW) / 2);
  const hudY = Math.round(view.top + TIMING.hudTopOffset);
  const hudRect: Rect = { x: hudX, y: hudY, w: hudW, h: TIMING.hudHeight };
  const buttons = buildBottomDock(view);
  const firstBtnY = buttons[0]?.y ?? view.bottom - TIMING.bottomMargin - TIMING.buttonSize;
  const board = computeBoardMetrics({
    safeTop: hudRect.y + hudRect.h + 14,
    safeBottom: firstBtnY - 18,
    width: view.width,
    rows,
    cols,
  });
  return { hudRect, board, buttons };
}

export function hitTestCell(at: Point, board: BoardLayout): Cell | null {
  const relX = at.x - (board.boardX + board.padding);
  const relY = at.y - (board.boardY + board.padding);
  if (relX < 0 || relY < 0) {
    return null;
  }
  const c = Math.floor(relX / board.cellSize);
  const r = Math.floor(relY / board.cellSize);
  if (r < 0 || r >= board.rows || c < 0 || c >= board.cols) {
    return null;
  }
  return { r, c };
}

export function hitTestButton(at: Point, layout: SceneLayout): ButtonId | null {
  for (const btn of layout.buttons) {
    if (at.x >= btn.x && at.x <= btn.x + btn.w && at.y >= btn.y && at.y <= btn.y + btn.h) {
      return btn.id;
    }
  }
  return null;
}
