import { roundRect } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { OpKind, Piece } from '../logic/types';
import { cellsOf } from '../logic/piece';
import { centerOf, type Layout } from './layout';
import type { Sprite } from './stage';

type Ctx = CanvasRenderingContext2D;

/** Cool-to-warm hue per doubling of the number, so merging visibly "heats" a tile up. */
export const hueFor = (value: number): number => (200 + Math.log2(Math.max(1, value)) * 38) % 360;

const OP_LABEL: Record<OpKind, string> = { mul2: 'x2', div2: '/2', add1: '+1' };
export const opLabel = (op: OpKind): string => OP_LABEL[op];

export function drawBoardFrame(ctx: Ctx, layout: Layout): void {
  const { board, cell } = layout;
  roundRect(ctx, { x: board.x - 6, y: board.y - 6, w: board.w + 12, h: board.h + 12 }, 16);
  ctx.fillStyle = CONFIG.colors.board;
  ctx.fill();
  ctx.strokeStyle = CONFIG.colors.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 1; c < CONFIG.cols; c++) {
    ctx.moveTo(board.x + c * cell, board.y);
    ctx.lineTo(board.x + c * cell, board.y + board.h);
  }
  for (let r = 1; r < CONFIG.rows; r++) {
    ctx.moveTo(board.x, board.y + r * cell);
    ctx.lineTo(board.x + board.w, board.y + r * cell);
  }
  ctx.stroke();
}

export interface TileLook {
  size: number;
  scale?: number;
  alpha?: number;
  ghost?: boolean;
}

/** One numbered tile centred at `at`. */
export function drawNumberTile(
  ctx: Ctx,
  at: { x: number; y: number },
  value: number,
  look: TileLook,
): void {
  const size = look.size * (look.scale ?? 1) - 4;
  const rect = { x: at.x - size / 2, y: at.y - size / 2, w: size, h: size };
  const hue = hueFor(value);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, look.alpha ?? 1)) * (look.ghost ? 0.3 : 1);
  roundRect(ctx, rect, size * 0.2);
  const gradient = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  gradient.addColorStop(0, `hsl(${hue} 80% 62%)`);
  gradient.addColorStop(1, `hsl(${hue} 75% 44%)`);
  ctx.fillStyle = gradient;
  ctx.fill();
  if (!look.ghost) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, size * 0.1);
  }
  ctx.fillStyle = '#0A0C16';
  const digits = String(value).length;
  ctx.font = `700 ${Math.round(look.size * (digits > 2 ? 0.34 : 0.46))}px "Space Grotesk", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), at.x, at.y + 1);
  ctx.restore();
}

export function drawOperatorTile(
  ctx: Ctx,
  at: { x: number; y: number },
  op: OpKind,
  look: TileLook,
): void {
  const size = look.size - 4;
  const rect = { x: at.x - size / 2, y: at.y - size / 2, w: size, h: size };
  ctx.save();
  ctx.globalAlpha = look.ghost ? 0.3 : 1;
  roundRect(ctx, rect, size * 0.5);
  ctx.fillStyle = '#1B1F3A';
  ctx.fill();
  ctx.strokeStyle = CONFIG.colors.gold;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = CONFIG.colors.gold;
  ctx.font = `800 ${Math.round(look.size * 0.4)}px "Space Grotesk", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opLabel(op), at.x, at.y + 1);
  ctx.restore();
}

export function drawSprite(ctx: Ctx, layout: Layout, sprite: Sprite): void {
  if (sprite.alpha <= 0.01) return;
  drawNumberTile(ctx, centerOf(layout, sprite.col, sprite.row), sprite.value, {
    size: layout.cell,
    scale: sprite.scale,
    alpha: sprite.alpha,
  });
}

/** The falling piece (or its landing ghost) on the board. */
export function drawPiece(ctx: Ctx, layout: Layout, piece: Piece, ghost: boolean): void {
  for (const { pos, value } of cellsOf(piece)) {
    if (pos.y < 0) continue;
    const at = centerOf(layout, pos.x, pos.y);
    const look = { size: layout.cell, ghost };
    if (value !== null) drawNumberTile(ctx, at, value, look);
    else if (piece.spec.kind === 'op') drawOperatorTile(ctx, at, piece.spec.op, look);
  }
}
