import { drawText, roundRect, type Rect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { drawIcon, FONT, glassPanel, type IconName } from './hud-kit';

type Ctx = CanvasRenderingContext2D;

export interface HudModel {
  readonly mode: string;
  readonly level: number;
  readonly moves: number;
  readonly score: number;
  readonly undosLeft: number | null;
  readonly canUndo: boolean;
  readonly timeLeftMs: number | null;
  readonly won: boolean;
  /** Smoothed fraction of tubes sorted, 0..1. */
  readonly progress: number;
  /** Seconds since the puzzle was solved. */
  readonly winT: number;
  readonly time: number;
}

export function formatTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

const MUTED = { font: `700 10px ${FONT}`, color: CONFIG.colors.textMuted } as const;
const VALUE = { font: `800 24px ${FONT}`, color: CONFIG.colors.text } as const;

function drawTimerPill(g: Ctx, center: { x: number; y: number }, model: HudModel): void {
  if (model.timeLeftMs === null) return;
  const low = model.timeLeftMs <= CONFIG.lowTimeMs;
  const pulse = low ? 0.5 + 0.5 * Math.sin(model.time * 9) : 0;
  const color = low ? CONFIG.colors.danger : CONFIG.colors.accent;
  const pill: Rect = { x: center.x - 50, y: center.y - 16, w: 100, h: 32 };
  roundRect(g, pill, 16);
  g.fillStyle = low ? `rgba(239,68,68,${0.14 + pulse * 0.16})` : 'rgba(6,182,212,0.14)';
  g.fill();
  drawIcon(g, 'timer', { x: pill.x + 22, y: center.y }, { size: 16, color });
  drawText(
    g,
    formatTime(model.timeLeftMs),
    { x: pill.x + 38, y: center.y + 1 },
    {
      font: `800 16px ${FONT}`,
      color,
      align: 'left',
    },
  );
}

function drawProgressBar(g: Ctx, rect: Rect, progress: number): void {
  const bar: Rect = { x: rect.x + 14, y: rect.y + rect.h - 5, w: rect.w - 28, h: 3 };
  roundRect(g, bar, 2);
  g.fillStyle = 'rgba(255,255,255,0.08)';
  g.fill();
  if (progress <= 0.005) return;
  const grad = g.createLinearGradient(bar.x, 0, bar.x + bar.w, 0);
  grad.addColorStop(0, CONFIG.colors.accent);
  grad.addColorStop(1, '#34D399');
  roundRect(g, { ...bar, w: Math.max(4, bar.w * progress) }, 2);
  g.fillStyle = grad;
  g.fill();
}

export function drawHeader(g: Ctx, rect: Rect, model: HudModel): void {
  glassPanel(g, rect, 18);
  const pad = 16;
  const cy = rect.y + rect.h / 2;
  const isBlitz = model.mode === 'blitz';
  const left = rect.x + pad;
  const right = rect.x + rect.w - pad;

  drawText(g, isBlitz ? 'MODE' : 'LEVEL', { x: left, y: rect.y + 17 }, { ...MUTED, align: 'left' });
  drawText(
    g,
    isBlitz ? 'Blitz' : String(model.level),
    { x: left, y: cy + 8 },
    {
      ...VALUE,
      align: 'left',
    },
  );
  drawText(g, 'MOVES', { x: right, y: rect.y + 17 }, { ...MUTED, align: 'right' });
  drawText(g, String(model.moves), { x: right, y: cy + 8 }, { ...VALUE, align: 'right' });

  drawTimerPill(g, { x: rect.x + rect.w / 2, y: cy }, model);
  drawProgressBar(g, rect, model.progress);
}

interface ButtonContent {
  icon: IconName;
  text: string;
}

interface ButtonState {
  enabled: boolean;
  accent: boolean;
}

function drawButton(g: Ctx, rect: Rect, content: ButtonContent, state: ButtonState): void {
  glassPanel(g, rect, 16, state.enabled ? 0.09 : 0.03);
  if (state.accent && state.enabled) {
    roundRect(g, rect, 16);
    g.fillStyle = 'rgba(6,182,212,0.18)';
    g.fill();
  }
  const color = state.enabled ? CONFIG.colors.text : 'rgba(148,163,184,0.5)';
  g.font = `700 14px ${FONT}`;
  const total = 26 + g.measureText(content.text).width;
  const startX = rect.x + rect.w / 2 - total / 2;
  const cy = rect.y + rect.h / 2;
  drawIcon(g, content.icon, { x: startX + 9, y: cy }, { size: 18, color });
  drawText(
    g,
    content.text,
    { x: startX + 26, y: cy + 1 },
    {
      font: `700 14px ${FONT}`,
      color,
      align: 'left',
    },
  );
}

export function drawControls(
  g: Ctx,
  rect: Rect,
  model: HudModel,
): { undoBtn: Rect; restartBtn: Rect } {
  const gap = 12;
  const btnW = Math.min(150, (rect.w - gap) / 2);
  const btnH = 48;
  const y = rect.y + (rect.h - btnH) / 2;
  const undoBtn: Rect = { x: rect.x + rect.w / 2 - gap / 2 - btnW, y, w: btnW, h: btnH };
  const restartBtn: Rect = { x: rect.x + rect.w / 2 + gap / 2, y, w: btnW, h: btnH };

  const undoText = model.undosLeft === null ? 'Undo' : `Undo (${model.undosLeft})`;
  drawButton(
    g,
    undoBtn,
    { icon: 'undo', text: undoText },
    { enabled: model.canUndo, accent: true },
  );
  drawButton(g, restartBtn, { icon: 'restart', text: 'Restart' }, { enabled: true, accent: false });
  return { undoBtn, restartBtn };
}
