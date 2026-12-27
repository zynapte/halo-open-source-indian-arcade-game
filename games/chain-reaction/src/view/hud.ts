import { roundRect } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { RunState } from '../logic/types';
import type { Layout } from './layout';

type Ctx = CanvasRenderingContext2D;

const LABEL_FONT = '600 11px Inter, system-ui, sans-serif';
const VALUE_FONT = '700 20px "Space Grotesk", system-ui, sans-serif';
const PIP_GAP = 26;
const PIP_RADIUS = 8;

function text(
  ctx: Ctx,
  content: string,
  at: { x: number; y: number },
  style: { font: string; color: string; align: CanvasTextAlign },
): void {
  ctx.fillStyle = style.color;
  ctx.font = style.font;
  ctx.textAlign = style.align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(content, at.x, at.y);
}

const label = (
  ctx: Ctx,
  content: string,
  at: { x: number; y: number },
  align: CanvasTextAlign,
): void => text(ctx, content, at, { font: LABEL_FONT, color: CONFIG.colors.muted, align });

const value = (
  ctx: Ctx,
  content: string,
  at: { x: number; y: number },
  align: CanvasTextAlign,
): void => text(ctx, content, at, { font: VALUE_FONT, color: CONFIG.colors.text, align });

/** Pips showing taps left. */
function drawTaps(ctx: Ctx, cx: number, y: number, left: number): void {
  for (let i = 0; i < CONFIG.tapsPerLevel; i++) {
    const x = cx + (i - (CONFIG.tapsPerLevel - 1) / 2) * PIP_GAP;
    const active = i < left;
    ctx.beginPath();
    ctx.arc(x, y, PIP_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = active ? CONFIG.colors.accent : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = active ? '#B6A5FF' : CONFIG.colors.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawGoalBar(ctx: Ctx, layout: Layout, state: RunState): void {
  const bar = { x: layout.hud.x, y: layout.hud.y + 64, w: layout.hud.w, h: 10 };
  roundRect(ctx, bar, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  const ratio = Math.min(1, state.levelScore / Math.max(1, state.goal));
  if (ratio <= 0) return;
  roundRect(ctx, { ...bar, w: Math.max(bar.h, bar.w * ratio) }, 5);
  ctx.fillStyle = state.levelScore >= state.goal ? CONFIG.colors.good : CONFIG.colors.accent;
  ctx.fill();
}

export function drawHud(ctx: Ctx, layout: Layout, state: RunState): void {
  const { x, y, w } = layout.hud;
  label(ctx, 'LEVEL', { x: x, y: y + 14 }, 'left');
  value(ctx, String(state.level), { x: x, y: y + 38 }, 'left');
  label(ctx, 'TAPS LEFT', { x: x + w / 2, y: y + 14 }, 'center');
  drawTaps(ctx, x + w / 2, y + 32, state.tapsLeft);
  label(ctx, 'GOAL', { x: x + w, y: y + 14 }, 'right');
  value(ctx, `${state.levelScore} / ${state.goal}`, { x: x + w, y: y + 38 }, 'right');
  drawGoalBar(ctx, layout, state);
}

export function drawLegend(ctx: Ctx, layout: Layout, state: RunState): void {
  const { x, y, w, h } = layout.legend;
  panel(ctx, { x, y, w, h });
  const center = x + w / 2;
  const title = {
    font: '700 14px "Space Grotesk", system-ui, sans-serif',
    color: CONFIG.colors.text,
    align: 'center',
  } as const;
  const sub = {
    font: '500 11px Inter, system-ui, sans-serif',
    color: CONFIG.colors.muted,
    align: 'center',
  } as const;
  text(ctx, `Link: sum ${state.target}`, { x: center, y: y + 26 }, title);
  text(ctx, 'or multiples. Chain = multiplier', { x: center, y: y + 46 }, sub);
}

function panel(ctx: Ctx, rect: { x: number; y: number; w: number; h: number }): void {
  roundRect(ctx, rect, 14);
  ctx.fillStyle = 'rgba(139,92,246,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(139,92,246,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** Hint chip; dimmed once the hint is used for this level or no taps remain. */
export function drawHintButton(ctx: Ctx, layout: Layout, state: RunState): void {
  const { x, y, w, h } = layout.hint;
  const enabled = state.status === 'playing' && state.tapsLeft > 0 && !state.hintUsed;
  roundRect(ctx, { x, y, w, h }, 14);
  ctx.fillStyle = enabled ? CONFIG.colors.warn : 'rgba(255,255,255,0.06)';
  ctx.fill();
  const color = enabled ? CONFIG.colors.bg : CONFIG.colors.muted;
  const cx = x + w / 2;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, y + 24, 8, 0, Math.PI * 2);
  ctx.moveTo(cx - 4, y + 36);
  ctx.lineTo(cx + 4, y + 36);
  ctx.stroke();
  text(
    ctx,
    state.hintUsed ? 'Used' : 'Hint',
    { x: cx, y: y + 54 },
    { font: '700 13px "Space Grotesk", system-ui, sans-serif', color, align: 'center' },
  );
}

/** Large live "CHAIN xN" counter drawn over the board during a cascade. */
export function drawChainCounter(
  ctx: Ctx,
  layout: Layout,
  chain: { count: number; scale: number; alpha: number },
): void {
  if (chain.alpha <= 0.01 || chain.count < 2) return;
  const cx = layout.board.x + layout.board.w / 2;
  const cy = layout.board.y + layout.board.h / 2;
  ctx.save();
  ctx.globalAlpha = Math.min(1, chain.alpha);
  ctx.translate(cx, cy);
  ctx.scale(chain.scale, chain.scale);
  ctx.shadowColor = CONFIG.colors.neon;
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 56px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`CHAIN x${chain.count}`, 0, 0);
  ctx.restore();
}

export function drawBanner(
  ctx: Ctx,
  layout: Layout,
  banner: { title: string; subtitle: string; stars?: number },
): void {
  const { title, subtitle } = banner;
  const { width, height } = layout;
  ctx.fillStyle = 'rgba(11,13,24,0.78)';
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = 'middle';
  text(
    ctx,
    title,
    { x: width / 2, y: height / 2 - 12 },
    {
      font: '700 34px "Space Grotesk", system-ui, sans-serif',
      color: CONFIG.colors.text,
      align: 'center',
    },
  );
  text(
    ctx,
    subtitle,
    { x: width / 2, y: height / 2 + 26 },
    { font: '600 16px Inter, system-ui, sans-serif', color: CONFIG.colors.warn, align: 'center' },
  );
}
