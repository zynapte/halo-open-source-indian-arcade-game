import { drawText, roundRect, type Rect } from '@halo/game-utils';
import { CONFIG } from '../config';
import { goalDone, goalProgress } from '../logic/goals';
import type { GameState, Goal } from '../logic/types';
import type { Layout } from './layout';
import { candySprite } from './sprites';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';
const CHIP_GAP = 8;
const SPRITE = 28;

function label(g: Ctx, text: string, at: { x: number; y: number }, align: CanvasTextAlign): void {
  drawText(g, text, at, { font: `700 11px ${FONT}`, color: CONFIG.colors.muted, align });
}

/** Score on the left, level pill in the middle (journey), moves or time on the right. */
export function drawHeader(g: Ctx, layout: Layout, state: GameState): void {
  const { x, y, w } = layout.header;
  label(g, 'SCORE', { x, y: y + 12 }, 'left');
  drawText(
    g,
    state.score.toLocaleString(),
    { x, y: y + 38 },
    { font: `800 28px ${FONT}`, color: CONFIG.colors.text, align: 'left' },
  );
  const timed = state.timeLeftMs !== null;
  const value = timed
    ? `${Math.ceil((state.timeLeftMs ?? 0) / 1000)}s`
    : String(state.movesLeft ?? 0);
  const low = timed ? (state.timeLeftMs ?? 0) < 10_000 : (state.movesLeft ?? 0) <= 5;
  label(g, timed ? 'TIME' : 'MOVES', { x: x + w, y: y + 12 }, 'right');
  drawText(
    g,
    value,
    { x: x + w, y: y + 38 },
    { font: `800 28px ${FONT}`, color: low ? '#FF4D6D' : CONFIG.colors.accent, align: 'right' },
  );
  if (state.level > 0) drawLevelPill(g, x + w / 2, y + 26, state.level);
}

function drawLevelPill(g: Ctx, cx: number, cy: number, level: number): void {
  roundRect(g, { x: cx - 38, y: cy - 14, w: 76, h: 28 }, 14);
  const fill = g.createLinearGradient(0, cy - 14, 0, cy + 14);
  fill.addColorStop(0, '#FF8AC0');
  fill.addColorStop(1, '#D63384');
  g.fillStyle = fill;
  g.fill();
  drawText(
    g,
    `LEVEL ${level}`,
    { x: cx, y: cy + 1 },
    { font: `800 13px ${FONT}`, color: '#FFFFFF' },
  );
}

function check(g: Ctx, cx: number, cy: number): void {
  g.strokeStyle = '#2EE59D';
  g.lineWidth = 3.5;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(cx - 7, cy);
  g.lineTo(cx - 2, cy + 6);
  g.lineTo(cx + 8, cy - 6);
  g.stroke();
}

function jellyIcon(g: Ctx, cx: number, cy: number): void {
  roundRect(g, { x: cx - 11, y: cy - 11, w: 22, h: 22 }, 7);
  const fill = g.createLinearGradient(cx, cy - 11, cx, cy + 11);
  fill.addColorStop(0, '#FFB6D9');
  fill.addColorStop(1, '#E0489A');
  g.fillStyle = fill;
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.beginPath();
  g.ellipse(cx - 3, cy - 5, 5, 2.5, -0.4, 0, Math.PI * 2);
  g.fill();
}

function goalValue(goal: Goal, levelScore: number): string {
  if (goal.type === 'score') return Math.max(0, goal.target - levelScore).toLocaleString();
  return String(Math.max(0, goal.target - goal.got));
}

function drawChip(g: Ctx, rect: Rect, goal: Goal, state: GameState): void {
  const done = goalDone(goal, state.levelScore);
  roundRect(g, rect, 12);
  g.fillStyle = done ? 'rgba(46,229,157,0.16)' : 'rgba(255,255,255,0.07)';
  g.fill();
  g.strokeStyle = done ? 'rgba(46,229,157,0.6)' : 'rgba(255,255,255,0.12)';
  g.lineWidth = 1.5;
  g.stroke();
  const cy = rect.y + rect.h / 2;
  const iconX = rect.x + 20;
  if (goal.type === 'collect')
    g.drawImage(
      candySprite({ kind: goal.kind, special: 'none' }, SPRITE * 2),
      iconX - SPRITE / 2,
      cy - SPRITE / 2,
      SPRITE,
      SPRITE,
    );
  else if (goal.type === 'jelly') jellyIcon(g, iconX, cy);
  else drawScoreBar(g, rect, goalProgress(goal, state.levelScore));
  if (done) check(g, rect.x + rect.w - 20, cy);
  else
    drawText(
      g,
      goalValue(goal, state.levelScore),
      { x: rect.x + rect.w - 12, y: cy + 1 },
      { font: `800 15px ${FONT}`, color: '#FFFFFF', align: 'right' },
    );
}

function drawScoreBar(g: Ctx, rect: Rect, progress: number): void {
  const bar = { x: rect.x + 10, y: rect.y + rect.h - 10, w: rect.w - 20, h: 4 };
  roundRect(g, bar, 2);
  g.fillStyle = 'rgba(255,255,255,0.14)';
  g.fill();
  roundRect(g, { ...bar, w: Math.max(4, bar.w * progress) }, 2);
  g.fillStyle = CONFIG.colors.accent;
  g.fill();
}

/** One chip per goal: the sweet to collect, jelly, or a score bar, with what is still needed. */
export function drawGoals(g: Ctx, layout: Layout, state: GameState): void {
  const { goals } = state;
  if (goals.length === 0) return;
  const r = layout.goals;
  const w = Math.min(150, (r.w - CHIP_GAP * (goals.length - 1)) / goals.length);
  const total = w * goals.length + CHIP_GAP * (goals.length - 1);
  goals.forEach((goal, i) =>
    drawChip(
      g,
      { x: r.x + (r.w - total) / 2 + i * (w + CHIP_GAP), y: r.y + 4, w, h: r.h - 10 },
      goal,
      state,
    ),
  );
}
