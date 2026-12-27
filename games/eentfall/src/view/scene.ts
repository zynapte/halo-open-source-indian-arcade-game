import { roundRect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { cellsOf } from '../logic/pieces';
import type { GameState } from '../logic/state';
import { drawCell, drawMiniPiece, drawPanel } from './draw';
import { PREVIEW, type Layout } from './layout';

type Ctx = CanvasRenderingContext2D;

export function drawBoard(ctx: Ctx, layout: Layout, state: GameState): void {
  const { board } = layout;
  roundRect(ctx, board, 8);
  ctx.fillStyle = CONFIG.colors.boardBg;
  ctx.fill();
  drawGrid(ctx, layout);
  drawLocked(ctx, layout, state);
  if (state.gameOver) return;
  drawPiece(ctx, layout, state, true);
  drawPiece(ctx, layout, state, false);
}

function drawGrid(ctx: Ctx, { board, cell }: Layout): void {
  ctx.strokeStyle = CONFIG.colors.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 1; c < CONFIG.cols; c++) {
    ctx.moveTo(board.x + c * cell, board.y);
    ctx.lineTo(board.x + c * cell, board.y + board.h);
  }
  for (let r = 1; r < CONFIG.visibleRows; r++) {
    ctx.moveTo(board.x, board.y + r * cell);
    ctx.lineTo(board.x + board.w, board.y + r * cell);
  }
  ctx.stroke();
}

function drawLocked(ctx: Ctx, { board, cell }: Layout, state: GameState): void {
  state.grid.forEach((row, r) => {
    if (r < CONFIG.hiddenRows) return;
    row.forEach((type, c) => {
      if (!type) return;
      const at = { x: board.x + c * cell, y: board.y + (r - CONFIG.hiddenRows) * cell, size: cell };
      drawCell(ctx, at, type);
    });
  });
}

function drawPiece(ctx: Ctx, { board, cell }: Layout, state: GameState, ghost: boolean): void {
  const piece = ghost ? { ...state.piece, y: state.ghostY } : state.piece;
  for (const { x, y } of cellsOf(piece)) {
    const row = y - CONFIG.hiddenRows;
    if (row < 0) continue;
    drawCell(ctx, { x: board.x + x * cell, y: board.y + row * cell, size: cell }, piece.type, {
      ghost,
    });
  }
}

export function drawHold(ctx: Ctx, layout: Layout, state: GameState): void {
  drawPanel(ctx, layout.hold, 'HOLD');
  if (!state.hold) return;
  const { x, y, w, h } = layout.hold;
  const center = { x: x + w / 2, y: y + PREVIEW.title + (h - PREVIEW.title) / 2 };
  drawMiniPiece(ctx, center, state.hold, {
    size: Math.floor(layout.cell * 0.55),
    alpha: state.canHold ? 1 : 0.35,
  });
}

export function drawNext(ctx: Ctx, layout: Layout, state: GameState): void {
  drawPanel(ctx, layout.next, 'NEXT');
  const { x, y, w, h } = layout.next;
  const slot = w / PREVIEW.count;
  state.next.slice(0, PREVIEW.count).forEach((type, index) => {
    const center = { x: x + slot * (index + 0.5), y: y + PREVIEW.title + (h - PREVIEW.title) / 2 };
    drawMiniPiece(ctx, center, type, {
      // Four cells (the long piece) plus a gap must fit one slot.
      size: Math.floor(Math.min(layout.cell * (index === 0 ? 0.5 : 0.4), slot / 4.6)),
    });
  });
}

function formatTime(ms: number): string {
  const total = Math.floor(ms / 10);
  const minutes = Math.floor(total / 6000);
  const seconds = Math.floor((total % 6000) / 100);
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(total % 100).padStart(2, '0')}`;
}

function statCell(ctx: Ctx, at: { x: number; y: number }, label: string, value: string): void {
  ctx.textAlign = 'center';
  ctx.fillStyle = CONFIG.colors.textMuted;
  ctx.font = '600 9px Inter, system-ui, sans-serif';
  ctx.fillText(label, at.x, at.y);
  ctx.fillStyle = CONFIG.colors.text;
  ctx.font = '700 14px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(value, at.x, at.y + 16);
}

export function drawStats(ctx: Ctx, layout: Layout, state: GameState): void {
  const { x, y, w } = layout.stats;
  drawPanel(ctx, layout.stats, 'SCORE');
  ctx.textAlign = 'center';
  ctx.fillStyle = CONFIG.colors.text;
  ctx.font = '800 20px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(state.score.toLocaleString(), x + w / 2, y + 40);
  const sprint = state.mode === 'sprint';
  const lines = sprint ? `${state.lines}/${CONFIG.sprintTargetLines}` : String(state.lines);
  statCell(
    ctx,
    { x: x + w * 0.27, y: y + 56 },
    sprint ? 'TIME' : 'LEVEL',
    sprint ? formatTime(state.elapsedMs) : String(state.level),
  );
  statCell(ctx, { x: x + w * 0.73, y: y + 56 }, 'LINES', lines);
}

const HINTS = ['Drag to move', 'Tap to rotate', 'Swipe down to drop', 'Swipe up to hold'];

/** Touch hints over the lower board while the player is learning the controls. */
export function drawHint(ctx: Ctx, { board }: Layout): void {
  const lineH = 26;
  const top = board.y + board.h - HINTS.length * lineH - 24;
  roundRect(
    ctx,
    { x: board.x + 12, y: top - 14, w: board.w - 24, h: HINTS.length * lineH + 20 },
    14,
  );
  ctx.fillStyle = 'rgba(13,14,21,0.82)';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = CONFIG.colors.text;
  ctx.font = '600 14px "Space Grotesk", system-ui, sans-serif';
  HINTS.forEach((line, i) => ctx.fillText(line, board.x + board.w / 2, top + 8 + i * lineH));
}
