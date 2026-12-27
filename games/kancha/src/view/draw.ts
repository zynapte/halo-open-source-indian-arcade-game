import { drawText, type View } from '@halo/game-utils';
import { arena, CONFIG, fitArena, shooterHome } from '../config';
import type { GameState } from '../logic/game';
import type { Marble } from '../logic/physics';

type Ctx = CanvasRenderingContext2D;

export interface Scale {
  k: number;
  x: number;
  y: number;
}

/** Fit the 100 x 140 world into the free area under the shell HUD, centred horizontally. */
export function scaleFor(view: View): Scale {
  const free = view.bottom - view.top - 28;
  fitArena(free / view.width);
  const k = Math.min(view.width / CONFIG.width, free / arena.height);
  return { k, x: (view.width - CONFIG.width * k) / 2, y: view.top + 28 };
}

export const toWorld = (s: Scale, px: number, py: number): { x: number; y: number } => ({
  x: (px - s.x) / s.k,
  y: (py - s.y) / s.k,
});

const hueOf = (m: Marble): number => CONFIG.marbleHues[m.id % CONFIG.marbleHues.length] ?? 200;

const TAU = Math.PI * 2;
const BAND_HALF = 2.6;
const DOTS = 9;

/** Rubber bands from two posts to the pulled-back shooter, a fading dotted path and a power ring. */
export function drawAim(ctx: Ctx, s: Scale, pull: { x: number; y: number }, power: number): void {
  const from = shooterHome();
  const cx = s.x + from.x * s.k;
  const cy = s.y + from.y * s.k;
  const tipX = cx + pull.x * s.k;
  const tipY = cy + pull.y * s.k;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `hsl(${120 - power * 120} 85% 60%)`;
  ctx.lineWidth = Math.max(2, s.k * (0.9 - power * 0.4));
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * BAND_HALF * s.k, cy);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(2, s.k * 0.5);
  ctx.beginPath();
  ctx.arc(cx, cy, s.k * 5.6, -Math.PI / 2, -Math.PI / 2 + TAU * power);
  ctx.stroke();
  drawPath(ctx, s, pull, power);
  ctx.restore();
}

function drawPath(ctx: Ctx, s: Scale, pull: { x: number; y: number }, power: number): void {
  const len = Math.hypot(pull.x, pull.y) || 1;
  const from = shooterHome();
  const reach = (20 + power * 90) * s.k;
  for (let i = 1; i <= DOTS; i += 1) {
    const t = i / DOTS;
    ctx.globalAlpha = 1 - t * 0.85;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(
      s.x + from.x * s.k - (pull.x / len) * reach * t,
      s.y + from.y * s.k - (pull.y / len) * reach * t,
      Math.max(1.5, s.k * (0.75 - t * 0.35)),
      0,
      TAU,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx: Ctx, view: View, state: GameState): void {
  const y = view.top + 8;
  const font = '700 14px "Space Grotesk", system-ui, sans-serif';
  drawText(
    ctx,
    `Level ${state.level}`,
    { x: 16, y },
    { font, color: CONFIG.colors.text, align: 'left' },
  );
  drawText(
    ctx,
    `${state.marbles.filter((m) => m.kind === 'target').length} in the ring`,
    { x: view.width / 2, y },
    { font, color: CONFIG.colors.muted },
  );
  const pips = Array.from(
    { length: state.shotsLeft + (state.phase === 'rolling' ? 0 : 0) },
    (_, i) => i,
  );
  pips.forEach((i) => {
    ctx.beginPath();
    ctx.arc(view.width - 20 - i * 16, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = CONFIG.colors.gold;
    ctx.fill();
  });
  if (state.phase === 'cleared')
    drawText(
      ctx,
      'RING CLEARED',
      { x: view.width / 2, y: view.top + 60 },
      { font: '800 28px "Space Grotesk", system-ui, sans-serif', color: CONFIG.colors.good },
    );
}

export { hueOf };
