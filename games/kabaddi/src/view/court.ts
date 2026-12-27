import type { View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Pos } from '../logic/types';

type Ctx = CanvasRenderingContext2D;

export interface Scale {
  k: number;
  x: number;
  y: number;
}

const HUD_H = 62;
const LOBBY = 6;
const BAULK = 14;

export function scaleFor(view: View): Scale {
  const top = view.top + HUD_H;
  const k = Math.min(view.width / CONFIG.width, (view.bottom - 22 - top) / CONFIG.height);
  return { k, x: (view.width - CONFIG.width * k) / 2, y: top };
}

export const toWorld = (s: Scale, px: number, py: number): Pos => ({
  x: (px - s.x) / s.k,
  y: (py - s.y) / s.k,
});

export const toScreen = (s: Scale, p: Pos): Pos => ({ x: s.x + p.x * s.k, y: s.y + p.y * s.k });

function line(ctx: Ctx, s: Scale, a: Pos, b: Pos): void {
  const from = toScreen(s, a);
  const to = toScreen(s, b);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

/** The court: the defenders' half is shaded, with lobby strips, a bonus-style baulk line and the midline. */
export function drawCourt(ctx: Ctx, view: View, s: Scale): void {
  const { width, height, mid } = CONFIG;
  ctx.fillStyle = CONFIG.colors.bg;
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.fillStyle = CONFIG.colors.court;
  ctx.fillRect(s.x, s.y, width * s.k, height * s.k);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(s.x, s.y, width * s.k, mid * s.k);
  ctx.strokeStyle = CONFIG.colors.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(s.x, s.y, width * s.k, height * s.k);
  line(ctx, s, { x: 0, y: mid }, { x: width, y: mid });
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.55;
  line(ctx, s, { x: LOBBY, y: 0 }, { x: LOBBY, y: height });
  line(ctx, s, { x: width - LOBBY, y: 0 }, { x: width - LOBBY, y: height });
  line(ctx, s, { x: 0, y: mid + BAULK }, { x: width, y: mid + BAULK });
  line(ctx, s, { x: 0, y: mid - BAULK * 2 }, { x: width, y: mid - BAULK * 2 });
  ctx.globalAlpha = 1;
}
