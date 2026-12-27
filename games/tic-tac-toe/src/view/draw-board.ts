import { roundRect } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState, Player, WinLine } from '../logic/types';
import type { BoardLayout } from './layout';

export function drawBoard(
  g: CanvasRenderingContext2D,
  layout: BoardLayout,
  state: GameState,
): void {
  const { boardRect, cells } = layout;

  roundRect(g, boardRect, 18);
  g.fillStyle = CONFIG.colors.boardBg;
  g.fill();
  g.strokeStyle = CONFIG.colors.boardBorder;
  g.lineWidth = 2;
  g.stroke();

  const winSet = new Set(state.winLine ? state.winLine.cells : []);

  for (const cell of cells) {
    const isWinCell = winSet.has(cell.index);
    const val = state.board[cell.index];

    roundRect(g, cell.rect, layout.gridSize === 5 ? 8 : 12);
    g.fillStyle = isWinCell
      ? state.winner === 'X'
        ? 'rgba(0, 240, 255, 0.22)'
        : 'rgba(255, 42, 133, 0.22)'
      : CONFIG.colors.cellBg;
    g.fill();

    if (isWinCell) {
      g.strokeStyle = state.winner === 'X' ? CONFIG.colors.xColor : CONFIG.colors.oColor;
      g.lineWidth = 2;
      g.stroke();
    }

    if (val === 'X') {
      drawX(g, cell.center, cell.rect.w * 0.32, isWinCell);
    } else if (val === 'O') {
      drawO(g, cell.center, cell.rect.w * 0.32, isWinCell);
    }
  }
}

export function drawX(
  g: CanvasRenderingContext2D,
  center: { x: number; y: number },
  radius: number,
  highlight: boolean,
): void {
  g.save();
  g.lineWidth = Math.max(5, radius * 0.26);
  g.lineCap = 'round';
  g.strokeStyle = CONFIG.colors.xColor;
  g.shadowColor = highlight ? CONFIG.colors.xColor : CONFIG.colors.xGlow;
  g.shadowBlur = highlight ? 14 : 6;

  g.beginPath();
  g.moveTo(center.x - radius, center.y - radius);
  g.lineTo(center.x + radius, center.y + radius);
  g.stroke();

  g.beginPath();
  g.moveTo(center.x + radius, center.y - radius);
  g.lineTo(center.x - radius, center.y + radius);
  g.stroke();

  g.restore();
}

export function drawO(
  g: CanvasRenderingContext2D,
  center: { x: number; y: number },
  radius: number,
  highlight: boolean,
): void {
  g.save();
  g.lineWidth = Math.max(5, radius * 0.26);
  g.strokeStyle = CONFIG.colors.oColor;
  g.shadowColor = highlight ? CONFIG.colors.oColor : CONFIG.colors.oGlow;
  g.shadowBlur = highlight ? 14 : 6;

  g.beginPath();
  g.arc(center.x, center.y, radius, 0, Math.PI * 2);
  g.stroke();

  g.restore();
}

export interface StrikeLineParams {
  layout: BoardLayout;
  winLine: WinLine;
  winner: Player;
  progress: number;
}

export function drawStrikeLine(g: CanvasRenderingContext2D, params: StrikeLineParams): void {
  const { layout, winLine, winner, progress } = params;
  const startCell = layout.cells[winLine.startIndex];
  const endCell = layout.cells[winLine.endIndex];
  if (!startCell || !endCell) return;

  const dx = endCell.center.x - startCell.center.x;
  const dy = endCell.center.y - startCell.center.y;
  const currentX = startCell.center.x + dx * progress;
  const currentY = startCell.center.y + dy * progress;

  g.save();
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.strokeStyle = winner === 'X' ? CONFIG.colors.winLine : CONFIG.colors.winLineO;
  g.shadowColor = winner === 'X' ? CONFIG.colors.winLineGlow : CONFIG.colors.winLineOGlow;
  g.shadowBlur = 16;

  g.beginPath();
  g.moveTo(startCell.center.x, startCell.center.y);
  g.lineTo(currentX, currentY);
  g.stroke();

  g.restore();
}
