import { roundRect, drawGlow } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Layout } from './layout';
import type { FloatText, Ring, Sprite } from './stage';

type Ctx = CanvasRenderingContext2D;

const hue = (value: number): number => CONFIG.orbHues[value - 1] ?? 200;
const TAU = Math.PI * 2;

/** Pixel centre of a (possibly fractional) board cell. */
export function centerOf(layout: Layout, col: number, row: number): { x: number; y: number } {
  const { board, cell } = layout;
  return { x: board.x + (col + 0.5) * cell, y: board.y + (row + 0.5) * cell };
}

export function drawBoardBackground(ctx: Ctx, layout: Layout): void {
  const { board, cell } = layout;
  const frame = { x: board.x - 6, y: board.y - 6, w: board.w + 12, h: board.h + 12 };
  roundRect(ctx, frame, 18);
  ctx.fillStyle = 'rgba(8,6,24,0.82)';
  ctx.fill();
  ctx.save();
  ctx.shadowColor = CONFIG.colors.neon;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = 'rgba(139,92,246,0.75)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(139,92,246,0.22)';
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

/** Pulsing ring around the cell a hint points at. */
export function drawHintMarker(
  ctx: Ctx,
  layout: Layout,
  pos: { x: number; y: number },
  nowMs: number,
): void {
  const { x, y } = centerOf(layout, pos.x, pos.y);
  const pulse = 0.5 + 0.5 * Math.sin(nowMs / 160);
  ctx.save();
  ctx.strokeStyle = CONFIG.colors.warn;
  ctx.shadowColor = CONFIG.colors.warn;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.6 + 0.4 * pulse;
  ctx.beginPath();
  ctx.arc(x, y, layout.cell * (0.46 + 0.06 * pulse), 0, TAU);
  ctx.stroke();
  ctx.restore();
}

function orbFill(
  ctx: Ctx,
  orb: { x: number; y: number; radius: number },
  h: number,
): CanvasGradient {
  const { x, y, radius } = orb;
  const gradient = ctx.createRadialGradient(
    x - radius * 0.35,
    y - radius * 0.4,
    radius * 0.1,
    x,
    y,
    radius,
  );
  gradient.addColorStop(0, `hsl(${h} 90% 72%)`);
  gradient.addColorStop(1, `hsl(${h} 75% 45%)`);
  return gradient;
}

export function drawOrb(ctx: Ctx, layout: Layout, sprite: Sprite): void {
  if (sprite.alpha <= 0.01) return;
  const { x, y } = centerOf(layout, sprite.col, sprite.row);
  const radius = layout.cell * 0.4 * sprite.scale;
  const h = hue(sprite.value);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, sprite.alpha));
  drawGlow(
    ctx,
    { x, y },
    {
      from: radius * 0.8,
      to: radius * 1.4,
      inner: `hsla(${h} 90% 60% / 0.45)`,
      outer: `hsla(${h} 90% 60% / 0)`,
    },
  );
  ctx.fillStyle = orbFill(ctx, { x, y, radius }, h);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(x - radius * 0.35, y - radius * 0.45, radius * 0.28, radius * 0.16, -0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = CONFIG.colors.bg;
  ctx.font = `700 ${Math.round(layout.cell * 0.42)}px "Space Grotesk", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(sprite.value), x, y + 1);
  ctx.restore();
}

export function drawRing(ctx: Ctx, layout: Layout, ring: Ring): void {
  const { x, y } = centerOf(layout, ring.col, ring.row);
  ctx.save();
  ctx.globalAlpha = Math.max(0, ring.alpha) * 0.9;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3 * (1 - ring.radius) + 1;
  ctx.beginPath();
  ctx.arc(x, y, layout.cell * (0.3 + ring.radius * 1.2), 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawFloat(ctx: Ctx, layout: Layout, item: FloatText): void {
  const { x, y } = centerOf(layout, item.col, item.row);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, item.alpha));
  ctx.fillStyle = CONFIG.colors.warn;
  ctx.font = `700 ${Math.round(layout.cell * 0.3)}px "Space Grotesk", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.text, x, y - layout.cell * (0.3 + item.lift * 0.6));
  ctx.restore();
}
