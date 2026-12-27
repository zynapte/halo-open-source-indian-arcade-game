import { roundRect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { isPrime, findNearestPrimes, calculateScore } from '../logic/primes';
import { selectedSum, spawnIntervalMs } from '../logic/game';
import { levelOf, levelProgress } from '../logic/progress';
import type { GameState } from '../logic/types';
import type { Layout, Rect } from './layout';

type Ctx = CanvasRenderingContext2D;

interface TextStyle {
  font: string;
  color: string;
  align: CanvasTextAlign;
}

function text(ctx: Ctx, content: string, at: { x: number; y: number }, style: TextStyle): void {
  ctx.fillStyle = style.color;
  ctx.font = style.font;
  ctx.textAlign = style.align;
  ctx.textBaseline = 'middle';
  ctx.fillText(content, at.x, at.y);
}

const clock = (ms: number): string => {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const LABEL = '700 13px Inter, system-ui, sans-serif';

const FONT_HEAD = '700 16px "Space Grotesk", system-ui, sans-serif';

/** Level and progress to the next one (left), combo in the middle, Blitz clock or prime count (right). */
export function drawStatus(ctx: Ctx, layout: Layout, state: GameState): void {
  const { x, y, w, h } = layout.status;
  const mid = y + h / 2;
  const level = levelOf(state.primesPopped);
  text(
    ctx,
    `LV ${level}`,
    { x, y: mid },
    { font: FONT_HEAD, color: CONFIG.colors.accent, align: 'left' },
  );
  const bar = { x: x + 54, y: mid - 3, w: 64, h: 6 };
  ctx.fillStyle = '#262438';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = CONFIG.colors.accent;
  ctx.fillRect(bar.x, bar.y, bar.w * levelProgress(state.primesPopped), bar.h);
  if (state.combo > 1) {
    const hot = CONFIG.comboMilestones.includes(state.combo)
      ? CONFIG.colors.prime
      : CONFIG.colors.accent;
    text(
      ctx,
      `COMBO x${state.combo}`,
      { x: bar.x + bar.w + 14, y: mid },
      { font: LABEL, color: hot, align: 'left' },
    );
  }
  const timed = state.mode === 'timed';
  const right = timed ? clock(state.timeLeftMs) : `${state.score.toLocaleString()}`;
  const low = timed && state.timeLeftMs < 10_000;
  text(
    ctx,
    right,
    { x: x + w, y: mid },
    { font: FONT_HEAD, color: low ? CONFIG.colors.danger : CONFIG.colors.text, align: 'right' },
  );
}

/** The prime collection: each prime lights up the first time you pop it this run. */
export function drawCollection(ctx: Ctx, layout: Layout, state: GameState, sum: number): void {
  const { x, y, w, h } = layout.strip;
  const list = CONFIG.collection;
  const step = w / list.length;
  list.forEach((prime, i) => {
    const lit = state.discovered.includes(prime);
    const aimed = !lit && sum === prime;
    const rect: Rect = { x: x + i * step + 1.5, y, w: step - 3, h };
    roundRect(ctx, rect, 7);
    ctx.fillStyle = lit
      ? CONFIG.colors.accent
      : aimed
        ? CONFIG.colors.primeBg
        : 'rgba(255,255,255,0.06)';
    ctx.fill();
    if (aimed) {
      ctx.strokeStyle = CONFIG.colors.prime;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    const color = lit ? '#2A1E00' : aimed ? CONFIG.colors.prime : CONFIG.colors.muted;
    text(
      ctx,
      String(prime),
      { x: rect.x + rect.w / 2, y: y + h / 2 + 1 },
      { font: '700 11px Inter, system-ui, sans-serif', color, align: 'center' },
    );
  });
}

/** Bar showing how long until the next row rises; turns red when it is nearly full. */
export function drawSpawnBar(ctx: Ctx, layout: Layout, state: GameState): void {
  const bar = layout.spawnBar;
  ctx.fillStyle = '#262438';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  const progress = 1 - Math.max(0, state.spawnMs) / spawnIntervalMs(state);
  ctx.fillStyle = progress > 0.8 ? CONFIG.colors.danger : CONFIG.colors.accent;
  ctx.fillRect(bar.x, bar.y, bar.w * Math.min(1, Math.max(0, progress)), bar.h);
  if (state.combo > 1) {
    ctx.fillStyle = 'rgba(255,200,87,0.55)';
    ctx.fillRect(bar.x, bar.y + bar.h, bar.w * (state.comboMs / CONFIG.comboWindowMs), 2);
  }
}

function sumMessage(state: GameState, sum: number): { main: string; sub: string; ready: boolean } {
  const count = state.selected.length;
  if (count === 0)
    return {
      main: 'Tap tiles that add up to a prime',
      sub: '2 3 5 7 11 13 17 19 23 ...',
      ready: false,
    };
  if (isPrime(sum)) {
    const points = calculateScore(sum, count, Math.max(1, state.combo + 1));
    return {
      main: `${sum} is prime`,
      sub: `+${state.assisted ? Math.round(points * CONFIG.assistedScoreShare) : points} points`,
      ready: true,
    };
  }
  const { lower, higher } = findNearestPrimes(sum);
  return { main: `Sum ${sum}`, sub: `Nearest primes: ${lower ?? '-'} and ${higher}`, ready: false };
}

export function drawSumBadge(ctx: Ctx, layout: Layout, state: GameState, shake: number): void {
  const sum = selectedSum(state);
  const message = sumMessage(state, sum);
  const offset = Math.sin(shake * 28) * 7 * shake;
  const rect: Rect = { ...layout.sum, x: layout.sum.x + offset };
  roundRect(ctx, rect, 14);
  ctx.fillStyle = message.ready
    ? CONFIG.colors.primeBg
    : shake > 0
      ? 'rgba(255,59,48,0.18)'
      : CONFIG.colors.tileBg;
  ctx.fill();
  ctx.strokeStyle = message.ready
    ? CONFIG.colors.prime
    : shake > 0
      ? CONFIG.colors.danger
      : CONFIG.colors.tileBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const cx = rect.x + rect.w / 2;
  const main = message.ready ? CONFIG.colors.prime : CONFIG.colors.text;
  text(
    ctx,
    message.main,
    { x: cx, y: rect.y + 16 },
    { font: '700 16px "Space Grotesk", system-ui, sans-serif', color: main, align: 'center' },
  );
  text(
    ctx,
    message.sub,
    { x: cx, y: rect.y + 33 },
    { font: '500 11px Inter, system-ui, sans-serif', color: CONFIG.colors.muted, align: 'center' },
  );
}

function button(ctx: Ctx, rect: Rect, look: { fill: string; label: string; color: string }): void {
  const { fill, label, color } = look;
  roundRect(ctx, rect, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  text(
    ctx,
    label,
    { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 },
    { font: '700 16px "Space Grotesk", system-ui, sans-serif', color, align: 'center' },
  );
}

export function drawButtons(ctx: Ctx, layout: Layout, state: GameState, canPop: boolean): void {
  button(ctx, layout.clear, {
    fill: 'rgba(255,255,255,0.07)',
    label: 'Clear',
    color: CONFIG.colors.muted,
  });
  const hintOn = state.hints > 0;
  button(ctx, layout.hint, {
    fill: hintOn ? 'rgba(255,200,87,0.16)' : 'rgba(255,255,255,0.05)',
    label: `Hint ${state.hints}`,
    color: hintOn ? CONFIG.colors.accent : CONFIG.colors.muted,
  });
  button(ctx, layout.pop, {
    fill: canPop ? CONFIG.colors.prime : 'rgba(255,255,255,0.07)',
    label: 'POP',
    color: canPop ? '#04241A' : CONFIG.colors.muted,
  });
}
