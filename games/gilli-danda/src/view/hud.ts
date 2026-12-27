import { drawText, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import { markerPos, type GameState } from '../logic/game';
import { drawResultCard } from './result-card';

type Ctx = CanvasRenderingContext2D;

function drawFieldBar(
  ctx: Ctx,
  bar: { x: number; y: number; w: number; h: number },
  state: GameState,
): void {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.roundRect(bar.x, bar.y, bar.w, bar.h, 4);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const at = (m: number): number => bar.x + (m / CONFIG.farMetres) * bar.w;

  // Danger zones for fielders
  for (const f of state.fielders) {
    const fx = at(f - CONFIG.fielderCatchRadius);
    const fw = (CONFIG.fielderCatchRadius * 2 * bar.w) / CONFIG.farMetres;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
    ctx.fillRect(fx, bar.y, fw, bar.h);
  }

  // Current hit landing position
  const landed = state.attempts[state.attempts.length - 1];
  if (state.phase === 'result' && landed?.outcome === 'hit') {
    const lx = at(landed.distance);
    ctx.fillStyle = CONFIG.colors.good;
    ctx.beginPath();
    ctx.arc(lx, bar.y + bar.h / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTop(ctx: Ctx, view: View, state: GameState): void {
  const y = view.top + 6;
  const cardW = view.width - 24;
  const cardX = 12;

  // Header background card
  ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
  ctx.beginPath();
  ctx.roundRect(cardX, y, cardW, 58, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Turn badge
  ctx.font = '700 13px "Space Grotesk", system-ui, sans-serif';
  ctx.fillStyle = CONFIG.colors.text;
  ctx.textAlign = 'left';
  ctx.fillText(
    `Turn ${Math.min(state.attempt + 1, CONFIG.attempts)}/${CONFIG.attempts}`,
    cardX + 12,
    y + 20,
  );

  // Score
  ctx.font = '800 15px "Space Grotesk", monospace';
  ctx.fillStyle = CONFIG.colors.gold;
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score} Danda`, view.width / 2, y + 20);

  // Wind
  const windTail = state.wind >= 0;
  const windStr = `${windTail ? '→' : '←'} ${Math.abs(state.wind).toFixed(1)} m/s`;
  ctx.font = '700 12px "Space Grotesk", system-ui, sans-serif';
  ctx.fillStyle = windTail ? CONFIG.colors.good : CONFIG.colors.bad;
  ctx.textAlign = 'right';
  ctx.fillText(windStr, cardX + cardW - 12, y + 20);

  // Field radar bar
  drawFieldBar(ctx, { x: cardX + 12, y: y + 32, w: cardW - 24, h: 8 }, state);
}

export function drawMeter(ctx: Ctx, view: View, state: GameState): void {
  const w = Math.min(280, view.width - 48);
  const bar = { x: (view.width - w) / 2, y: view.bottom - 90, w, h: 22 };

  // Frame
  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.beginPath();
  ctx.roundRect(bar.x, bar.y, bar.w, bar.h, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Sweet spot zone in center
  const sweet = bar.w * (1 - CONFIG.tipMinQuality);
  const grad = ctx.createLinearGradient(bar.x, bar.y, bar.x + bar.w, bar.y);
  grad.addColorStop(0, 'rgba(239, 68, 68, 0.3)');
  grad.addColorStop(0.35, 'rgba(234, 179, 8, 0.4)');
  grad.addColorStop(0.5, 'rgba(16, 185, 129, 0.8)');
  grad.addColorStop(0.65, 'rgba(234, 179, 8, 0.4)');
  grad.addColorStop(1, 'rgba(239, 68, 68, 0.3)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(bar.x + (bar.w - sweet) / 2, bar.y + 2, sweet, bar.h - 4, 8);
  ctx.fill();

  // Center bullseye notch
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(bar.x + bar.w / 2 - 2, bar.y - 2, 4, bar.h + 4);

  // Sweeping needle pointer
  const mx = bar.x + markerPos(state) * bar.w;
  ctx.fillStyle = CONFIG.colors.gold;
  ctx.shadowColor = CONFIG.colors.gold;
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(mx, bar.y + bar.h + 4);
  ctx.lineTo(mx - 7, bar.y + bar.h + 16);
  ctx.lineTo(mx + 7, bar.y + bar.h + 16);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
}

export function drawPrompt(ctx: Ctx, view: View, state: GameState): void {
  const y = view.bottom - 36;
  const font = '700 14px "Space Grotesk", system-ui, sans-serif';
  const center = { x: view.width / 2, y };

  if (state.phase === 'tip') {
    drawText(ctx, 'TAP WHEN NEEDLE HITS CENTER TO TIP', center, {
      font,
      color: CONFIG.colors.text,
    });
  } else if (state.phase === 'air') {
    drawText(ctx, 'SWING AS GILLI DROPS INTO GOLD ZONE', center, {
      font,
      color: CONFIG.colors.gold,
    });
  } else if (state.phase === 'result') {
    drawResultCard(ctx, view, state);
  }
}
