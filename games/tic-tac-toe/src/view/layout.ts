import type { Point, Rect, View } from '@halo/game-utils';
import { inside } from '@halo/game-utils';

export interface CellLayout {
  index: number;
  rect: Rect;
  center: Point;
}

export interface BoardLayout {
  boardRect: Rect;
  gridSize: number;
  cellSize: number;
  cellGap: number;
  cells: CellLayout[];
  hudRect: Rect;
  statusRect: Rect;
  footerRect: Rect;
  actionBtnRect: Rect;
}

interface PanelsLayout {
  hudRect: Rect;
  statusRect: Rect;
  footerRect: Rect;
  actionBtnRect: Rect;
  boardRect: Rect;
}

export function computeLayout(view: View, gridSize: number): BoardLayout {
  const panels = computePanels(view);
  const { cells, cellSize, cellGap } = computeCells(panels.boardRect, gridSize);

  return {
    ...panels,
    gridSize,
    cellSize,
    cellGap,
    cells,
  };
}

function computePanels(view: View): PanelsLayout {
  const { width, top, bottom } = view;

  const hudRect: Rect = { x: 16, y: top + 8, w: width - 32, h: 70 };
  const statusRect: Rect = { x: 24, y: hudRect.y + 76, w: width - 48, h: 44 };
  const footerRect: Rect = { x: 20, y: bottom - 68, w: width - 40, h: 60 };

  const actionBtnWidth = Math.min(220, width - 64);
  const actionBtnRect: Rect = {
    x: (width - actionBtnWidth) / 2,
    y: footerRect.y + 6,
    w: actionBtnWidth,
    h: 48,
  };

  const boardAreaTop = statusRect.y + 56;
  const boardAreaBottom = footerRect.y - 12;
  const boardAvailableH = boardAreaBottom - boardAreaTop;
  const boardDim = Math.min(width - 36, boardAvailableH, 380);

  const boardRect: Rect = {
    x: (width - boardDim) / 2,
    y: boardAreaTop + (boardAvailableH - boardDim) / 2,
    w: boardDim,
    h: boardDim,
  };

  return { hudRect, statusRect, footerRect, actionBtnRect, boardRect };
}

function computeCells(
  boardRect: Rect,
  gridSize: number,
): { cells: CellLayout[]; cellSize: number; cellGap: number } {
  const cellGap = gridSize === 5 ? 6 : 8;
  const padding = gridSize === 5 ? 10 : 12;
  const totalGaps = cellGap * (gridSize - 1);
  const usableBoard = boardRect.w - padding * 2;
  const cellSize = (usableBoard - totalGaps) / gridSize;

  const cells: CellLayout[] = [];
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const idx = r * gridSize + c;
      const x = boardRect.x + padding + c * (cellSize + cellGap);
      const y = boardRect.y + padding + r * (cellSize + cellGap);
      cells.push({
        index: idx,
        rect: { x, y, w: cellSize, h: cellSize },
        center: { x: x + cellSize / 2, y: y + cellSize / 2 },
      });
    }
  }

  return { cells, cellSize, cellGap };
}

export function cellAt(layout: BoardLayout, at: Point): number | null {
  for (const cell of layout.cells) {
    if (inside(cell.rect, at)) {
      return cell.index;
    }
  }
  return null;
}

export function isActionBtnClicked(layout: BoardLayout, at: Point): boolean {
  return inside(layout.actionBtnRect, at);
}
