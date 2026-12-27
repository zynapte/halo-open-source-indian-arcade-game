import { roundRect } from '@halo/game-utils';
import { CONFIG, type TetrominoType } from '../config';
import { matrixFor } from '../logic/pieces';
import type { Rect } from './layout';

export interface CellStyle {
  ghost?: boolean;
  alpha?: number;
}

/** One brick (eent): two courses with staggered mortar joints; `ghost` draws only an outline. */
export function drawCell(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; size: number },
  type: TetrominoType,
  style: CellStyle = {},
): void {
  const { size } = box;
  const colors = CONFIG.pieceColors[type];
  const inner: Rect = { x: box.x + 1, y: box.y + 1, w: size - 2, h: size - 2 };
  ctx.save();
  ctx.globalAlpha = style.alpha ?? 1;
  roundRect(ctx, inner, Math.max(1, size * 0.08));
  if (style.ghost) {
    ctx.fillStyle = CONFIG.colors.ghost;
    ctx.fill();
    ctx.strokeStyle = colors.fill;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    return;
  }
  const gradient = ctx.createLinearGradient(inner.x, inner.y, inner.x, inner.y + inner.h);
  gradient.addColorStop(0, colors.stroke);
  gradient.addColorStop(1, colors.fill);
  ctx.fillStyle = gradient;
  ctx.fill();
  drawMortar(ctx, inner);
  ctx.restore();
}

function drawMortar(ctx: CanvasRenderingContext2D, brick: Rect): void {
  const joint = Math.max(1, brick.w * 0.07);
  const half = brick.h / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(brick.x + 1, brick.y + 1, brick.w - 2, joint);
  ctx.fillStyle = 'rgba(20,12,8,0.4)';
  ctx.fillRect(brick.x, brick.y + half - joint / 2, brick.w, joint);
  ctx.fillRect(brick.x + brick.w * 0.62, brick.y, joint, half);
  ctx.fillRect(brick.x + brick.w * 0.3, brick.y + half, joint, half);
}

/** Piece centred in a box, trimmed to its bounding rows/cols (used by Hold and Next). */
export function drawMiniPiece(
  ctx: CanvasRenderingContext2D,
  center: { x: number; y: number },
  type: TetrominoType,
  look: { size: number; alpha?: number },
): void {
  const { size, alpha = 1 } = look;
  const filled = matrixFor(type, 0)
    .map((row, r) => row.map((v, c) => (v ? { r, c } : null)))
    .flat()
    .filter((cell) => cell !== null);
  const rows = filled.map((cell) => cell.r);
  const cols = filled.map((cell) => cell.c);
  const minR = Math.min(...rows);
  const minC = Math.min(...cols);
  const width = (Math.max(...cols) - minC + 1) * size;
  const height = (Math.max(...rows) - minR + 1) * size;
  for (const { r, c } of filled) {
    const x = center.x - width / 2 + (c - minC) * size;
    const y = center.y - height / 2 + (r - minR) * size;
    drawCell(ctx, { x, y, size }, type, { alpha });
  }
}

export function drawPanel(ctx: CanvasRenderingContext2D, rect: Rect, title: string): void {
  roundRect(ctx, rect, 10);
  ctx.fillStyle = CONFIG.colors.panelBg;
  ctx.fill();
  ctx.fillStyle = CONFIG.colors.textMuted;
  ctx.font = '600 10px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, rect.x + rect.w / 2, rect.y + 14);
}
