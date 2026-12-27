import { GAME_COLORS } from '../config';
import { roundRectPath } from './billy-draw';
import { drawIcon } from './icons';
import type { BoardLayout, Rect } from './layout';

type Ctx = CanvasRenderingContext2D;

const DISPLAY = '"Space Grotesk", system-ui, sans-serif';
const BODY = '"Plus Jakarta Sans", system-ui, sans-serif';

export interface TopHudInfo {
  label: string;
  title: string;
  statLabel: string;
  stat: string;
  hint?: string;
  progress?: { done: number; total: number };
  /** Set in Blitz: the stat is a clock and turns red when low. */
  timer?: { low: boolean };
  canUndo: boolean;
}

function glass(ctx: Ctx, rect: Rect, radius: number): void {
  roundRectPath(ctx, rect, radius);
  const fill = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  fill.addColorStop(0, 'rgba(255,255,255,0.1)');
  fill.addColorStop(1, 'rgba(255,255,255,0.04)');
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.stroke();
}

function text(ctx: Ctx, value: string, at: { x: number; y: number }, style: string): void {
  ctx.font = style;
  ctx.fillText(value, at.x, at.y);
}

/** Shrinks the font, then ellipsizes, until the text fits. */
function fit(
  ctx: Ctx,
  value: string,
  maxW: number,
  font: { weight: string; sizes: number[] },
): string {
  const { weight, sizes } = font;
  for (const size of sizes) {
    ctx.font = `${weight} ${size}px ${DISPLAY}`;
    if (ctx.measureText(value).width <= maxW) return ctx.font;
  }
  ctx.font = `${weight} ${sizes[sizes.length - 1]}px ${DISPLAY}`;
  return ctx.font;
}

function drawProgress(ctx: Ctx, rect: Rect, progress: { done: number; total: number }): void {
  const { done, total } = progress;
  const gap = 4;
  const w = (rect.w - 28 - gap * (total - 1)) / total;
  for (let i = 0; i < total; i += 1) {
    const seg: Rect = { x: rect.x + 14 + i * (w + gap), y: rect.y + rect.h - 9, w, h: 4 };
    roundRectPath(ctx, seg, 2);
    ctx.fillStyle = i < done ? GAME_COLORS.goldSpark : 'rgba(255,255,255,0.1)';
    ctx.fill();
  }
}

export function drawTopHud(ctx: Ctx, rect: Rect, info: TopHudInfo, time: number): void {
  ctx.save();
  glass(ctx, rect, 18);
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.fillStyle = GAME_COLORS.goldSpark;
  text(ctx, info.label, { x: rect.x + 16, y: rect.y + 16 }, `800 10px ${DISPLAY}`);
  ctx.fillStyle = GAME_COLORS.textPrimary;
  ctx.font = fit(ctx, info.title, rect.w * 0.55, { weight: '800', sizes: [18, 16, 14, 12] });
  ctx.fillText(info.title, rect.x + 16, rect.y + 34);

  const low = info.timer?.low ?? false;
  const pulse = low ? 0.55 + 0.45 * Math.sin(time * 9) : 1;
  ctx.textAlign = 'right';
  ctx.fillStyle = GAME_COLORS.textMuted;
  text(ctx, info.statLabel, { x: rect.x + rect.w - 16, y: rect.y + 16 }, `800 10px ${DISPLAY}`);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = low ? '#F87171' : GAME_COLORS.textPrimary;
  const statX = rect.x + rect.w - 16;
  text(ctx, info.stat, { x: statX, y: rect.y + 34 }, `800 18px ${DISPLAY}`);
  if (info.timer) {
    const w = ctx.measureText(info.stat).width;
    drawIcon(
      ctx,
      'timer',
      { x: statX - w - 14, y: rect.y + 34 },
      { size: 16, color: low ? '#F87171' : GAME_COLORS.goldSpark },
    );
  }
  ctx.globalAlpha = 1;
  if (info.progress && info.progress.total > 0) drawProgress(ctx, rect, info.progress);
  ctx.restore();
}

function drawRoundButton(ctx: Ctx, rect: Rect, icon: 'undo' | 'restart', enabled: boolean): void {
  ctx.save();
  glass(ctx, rect, 16);
  const color = enabled ? '#F8FAFC' : 'rgba(148,163,184,0.45)';
  drawIcon(ctx, icon, { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 }, { size: 22, color });
  ctx.restore();
}

/** Greedy word wrap into at most `maxLines` lines; the last line is ellipsized if text is left over. */
function wrapLines(ctx: Ctx, value: string, maxW: number, maxLines: number): string[] {
  const lines: string[] = [];
  let current = '';
  const words = value.split(' ');
  for (const [i, word] of words.entries()) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxW || !current) {
      current = next;
      continue;
    }
    lines.push(current);
    current = word;
    if (lines.length === maxLines - 1) {
      current = words.slice(i).join(' ');
      break;
    }
  }
  lines.push(current);
  const last = lines.length - 1;
  while (ctx.measureText(lines[last]!).width > maxW && lines[last]!.length > 1) {
    lines[last] = `${lines[last]!.slice(0, -2).trimEnd()}…`;
  }
  return lines;
}

function drawHint(ctx: Ctx, rect: Rect, hint: string): void {
  const celebrate = hint.includes('BUST');
  ctx.save();
  roundRectPath(ctx, rect, 14);
  ctx.fillStyle = celebrate ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.05)';
  ctx.fill();
  ctx.strokeStyle = celebrate ? 'rgba(52,211,153,0.5)' : 'rgba(255,255,255,0.08)';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = celebrate ? '#34D399' : GAME_COLORS.textMuted;
  ctx.font = `600 12px ${BODY}`;
  const lines = wrapLines(ctx, hint, rect.w - 20, 2);
  const lineH = 14;
  const startY = rect.y + rect.h / 2 - ((lines.length - 1) * lineH) / 2 + 1;
  lines.forEach((line, i) => ctx.fillText(line, rect.x + rect.w / 2, startY + i * lineH));
  ctx.restore();
}

export function drawBottomBar(ctx: Ctx, layout: BoardLayout, info: TopHudInfo): void {
  drawRoundButton(ctx, layout.undoBtn, 'undo', info.canUndo);
  drawRoundButton(ctx, layout.restartBtn, 'restart', true);
  if (info.hint) drawHint(ctx, layout.hintRect, info.hint);
}
