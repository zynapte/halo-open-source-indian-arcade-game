import { GAME_COLORS } from '../config';
import type { Direction } from '../logic/types';
import type { Rect } from './layout';

type Ctx = CanvasRenderingContext2D;

export function roundRectPath(ctx: Ctx, rect: Rect, r: number): void {
  const { x, y, w, h } = rect;
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function pupilOffset(facing: Direction, mag: number): { ox: number; oy: number } {
  if (facing === 'left') return { ox: -mag, oy: 0 };
  if (facing === 'right') return { ox: mag, oy: 0 };
  if (facing === 'up') return { ox: 0, oy: -mag };
  return { ox: 0, oy: mag };
}

export interface ChestDrawParams {
  x: number;
  y: number;
  size: number;
  unlocked: boolean;
  bounceScale: number;
  time: number;
}

function drawChestGlow(
  ctx: Ctx,
  center: { x: number; y: number },
  size: number,
  time: number,
): void {
  const { x: cx, y: cy } = center;
  const r = size * (0.62 + 0.06 * Math.sin(time * 4));
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  glow.addColorStop(0, 'rgba(251,191,36,0.55)');
  glow.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}

export function drawChestTile(ctx: Ctx, params: ChestDrawParams): void {
  const { x, y, size, unlocked, bounceScale, time } = params;
  const w = (size - size * 0.28) * bounceScale;
  const cx = x + size / 2;
  const rx = cx - w / 2;
  const ry = y + size / 2 - w / 2;
  if (unlocked) drawChestGlow(ctx, { x: cx, y: y + size / 2 }, size, time);

  ctx.save();
  const body = ctx.createLinearGradient(0, ry, 0, ry + w);
  body.addColorStop(0, unlocked ? '#34D399' : '#64748B');
  body.addColorStop(1, unlocked ? '#047857' : '#334155');
  ctx.fillStyle = body;
  roundRectPath(ctx, { x: rx, y: ry + w * 0.28, w, h: w * 0.72 }, size * 0.12);
  ctx.fill();
  const lidLift = unlocked ? -w * 0.12 : 0;
  ctx.fillStyle = unlocked ? '#6EE7B7' : '#94A3B8';
  roundRectPath(ctx, { x: rx - 1, y: ry + lidLift, w: w + 2, h: w * 0.42 }, size * 0.14);
  ctx.fill();
  ctx.fillStyle = unlocked ? GAME_COLORS.goldSpark : '#CBD5E1';
  roundRectPath(ctx, { x: cx - w * 0.11, y: ry + w * 0.34, w: w * 0.22, h: w * 0.24 }, 3);
  ctx.fill();
  ctx.restore();
}

export interface BillyDrawParams {
  x: number;
  y: number;
  size: number;
  facing: Direction;
  blinking: boolean;
  /** 0..1 progress of the current step (1 = standing still). */
  step: number;
  time: number;
}

function drawBillyBody(ctx: Ctx, box: Rect, depth: number): void {
  ctx.fillStyle = GAME_COLORS.billySide;
  roundRectPath(
    ctx,
    { x: box.x, y: box.y + depth * 0.5, w: box.w, h: box.w - depth * 0.2 },
    box.w * 0.24,
  );
  ctx.fill();
  const face = ctx.createLinearGradient(0, box.y, 0, box.y + box.w);
  face.addColorStop(0, '#7DD3FC');
  face.addColorStop(1, GAME_COLORS.billyBody);
  ctx.fillStyle = face;
  roundRectPath(ctx, { x: box.x, y: box.y, w: box.w, h: box.w - depth * 0.7 }, box.w * 0.24);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRectPath(
    ctx,
    { x: box.x + box.w * 0.12, y: box.y + box.w * 0.07, w: box.w * 0.34, h: box.w * 0.07 },
    3,
  );
  ctx.fill();
}

function drawAntenna(ctx: Ctx, box: Rect, time: number): void {
  const cx = box.x + box.w / 2;
  ctx.strokeStyle = GAME_COLORS.billySide;
  ctx.lineWidth = Math.max(2, box.w * 0.05);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, box.y + 1);
  ctx.lineTo(cx, box.y - box.w * 0.16);
  ctx.stroke();
  ctx.fillStyle = GAME_COLORS.goldSpark;
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 5);
  ctx.beginPath();
  ctx.arc(cx, box.y - box.w * 0.19, box.w * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawBilly(ctx: Ctx, params: BillyDrawParams): void {
  const { size, step, time } = params;
  const pad = size * 0.12;
  const box: Rect = { x: params.x + pad, y: params.y + pad, w: size - pad * 2, h: size - pad * 2 };
  const hop = Math.sin(Math.PI * Math.min(1, step)) * size * 0.14;
  const idle = step >= 1 ? Math.sin(time * 3) * 0.02 : 0;
  const stretch = 1 + Math.sin(Math.PI * Math.min(1, step)) * 0.08 + idle;
  const floorY = box.y + box.w;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(
    box.x + box.w / 2,
    floorY + 1,
    box.w * (0.42 - hop / size),
    size * 0.07,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  ctx.translate(box.x + box.w / 2, floorY - hop);
  ctx.scale(1 / stretch, stretch);
  ctx.translate(-(box.x + box.w / 2), -floorY);
  drawAntenna(ctx, box, time);
  drawBillyBody(ctx, box, Math.max(4, size * 0.09));
  drawBillyEyes(ctx, box, params.facing, params.blinking);
  ctx.restore();
}

function drawBillyEyes(ctx: Ctx, box: Rect, facing: Direction, blinking: boolean): void {
  const eyeY = box.y + box.w * 0.42;
  const leftX = box.x + box.w * 0.33;
  const rightX = box.x + box.w * 0.67;
  const eyeR = box.w * 0.125;
  const shift = pupilOffset(facing, eyeR * 0.36);

  if (blinking) {
    ctx.strokeStyle = GAME_COLORS.billyPupil;
    ctx.lineWidth = Math.max(2, box.w * 0.06);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftX - eyeR, eyeY);
    ctx.lineTo(leftX + eyeR, eyeY);
    ctx.moveTo(rightX - eyeR, eyeY);
    ctx.lineTo(rightX + eyeR, eyeY);
    ctx.stroke();
    return;
  }
  for (const ex of [leftX, rightX]) {
    ctx.fillStyle = GAME_COLORS.billyVisor;
    ctx.beginPath();
    ctx.arc(ex + shift.ox * 0.3, eyeY + shift.oy * 0.3, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GAME_COLORS.billyPupil;
    ctx.beginPath();
    ctx.arc(ex + shift.ox, eyeY + shift.oy, eyeR * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = GAME_COLORS.billyPupil;
  ctx.lineWidth = Math.max(1.5, box.w * 0.04);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(box.x + box.w / 2, box.y + box.w * 0.6, box.w * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}
