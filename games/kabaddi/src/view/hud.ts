import { drawText, roundRect, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState, Role, Side } from '../logic/types';

type Ctx = CanvasRenderingContext2D;

const FONT = '700 15px "Space Grotesk", system-ui, sans-serif';
const SMALL = '600 12px Inter, system-ui, sans-serif';

function bench(
  ctx: Ctx,
  at: { x: number; y: number },
  out: number,
  look: { color: string; dir: 1 | -1 },
): void {
  const { color, dir } = look;
  for (let i = 0; i < CONFIG.squad; i++) {
    ctx.beginPath();
    ctx.arc(at.x + dir * i * 11, at.y, 4, 0, Math.PI * 2);
    if (i < CONFIG.squad - out) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

function side(ctx: Ctx, view: View, state: GameState, who: Side): void {
  const you = who === 'you';
  const x = you ? 16 : view.width - 16;
  const color = you ? CONFIG.colors.you : CONFIG.colors.cpu;
  const align = you ? 'left' : 'right';
  drawText(
    ctx,
    `${you ? 'YOU' : 'CPU'} ${state.points[who]}`,
    { x, y: view.top + 8 },
    { font: FONT, color, align },
  );
  bench(ctx, { x: x + (you ? 4 : -4), y: view.top + 34 }, state.benched[who], {
    color,
    dir: you ? 1 : -1,
  });
}

function chant(ctx: Ctx, view: View, state: GameState): void {
  const w = 96;
  const x = (view.width - w) / 2;
  const y = view.top + 28;
  const frac = Math.max(0, state.chantMs / CONFIG.chantMs);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, { x, y, w, h: 8 }, 4);
  ctx.fill();
  if (frac <= 0) return;
  ctx.fillStyle = frac > 0.3 ? CONFIG.colors.good : CONFIG.colors.bad;
  roundRect(ctx, { x, y, w: w * frac, h: 8 }, 4);
  ctx.fill();
}

const roleText = (role: Role): string => (role === 'raid' ? 'YOUR RAID' : 'YOUR DEFENCE');

export function drawHud(ctx: Ctx, view: View, state: GameState, hint: string): void {
  side(ctx, view, state, 'you');
  side(ctx, view, state, 'cpu');
  const mid = view.width / 2;
  const label = `${roleText(state.role)}  ${Math.min(state.raid + 1, CONFIG.raids)}/${CONFIG.raids}`;
  drawText(ctx, label, { x: mid, y: view.top + 8 }, { font: SMALL, color: CONFIG.colors.muted });
  chant(ctx, view, state);
  drawText(
    ctx,
    hint,
    { x: mid, y: view.bottom - 10 },
    { font: '600 13px Inter, system-ui, sans-serif', color: CONFIG.colors.text },
  );
}

/** Result banner shown between raids. */
export function drawBanner(ctx: Ctx, view: View, title: string, detail: string): void {
  const w = Math.min(300, view.width - 32);
  const rect = { x: (view.width - w) / 2, y: view.height / 2 - 44, w, h: 88 };
  ctx.fillStyle = 'rgba(14,20,17,0.9)';
  roundRect(ctx, rect, 16);
  ctx.fill();
  const x = view.width / 2;
  drawText(
    ctx,
    title,
    { x, y: rect.y + 24 },
    { font: '700 22px "Space Grotesk", sans-serif', color: CONFIG.colors.text },
  );
  drawText(ctx, detail, { x, y: rect.y + 58 }, { font: SMALL, color: CONFIG.colors.muted });
}
