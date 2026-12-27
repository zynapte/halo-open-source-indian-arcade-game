import { drawText, roundRect, type Rect } from '@halo/game-utils';
import { CONFIG } from './config';
import { drawFlag, drawStumps } from './icons';
import type { Ball } from './logic/game';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const FONT = '"Space Grotesk", system-ui, sans-serif';

export interface Shown {
  runs: number;
  wickets: number;
  balls: number;
  target: number;
  history: Ball[];
}

const ballColor = (ball: Ball): string =>
  ball.out
    ? CONFIG.colors.bad
    : ball.runs >= 4
      ? CONFIG.colors.good
      : ball.runs > 0
        ? CONFIG.colors.gold
        : '#5B6B62';

export function drawPanel(g: Ctx, rect: Rect): void {
  roundRect(g, rect, 22);
  const fill = g.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  fill.addColorStop(0, '#1C2E24');
  fill.addColorStop(1, '#101A15');
  g.fillStyle = fill;
  g.fill();
}

/** Runs inside a ring that fills toward the target; the flag at the end carries the target number. */
function drawRing(g: Ctx, cx: number, cy: number, shown: Shown): void {
  const progress = Math.min(1, shown.runs / shown.target);
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,0.1)';
  g.beginPath();
  g.arc(cx, cy, 40, 0, TAU);
  g.stroke();
  g.strokeStyle = progress >= 1 ? CONFIG.colors.good : CONFIG.colors.gold;
  g.shadowColor = g.strokeStyle;
  g.shadowBlur = 10;
  g.beginPath();
  g.arc(cx, cy, 40, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
  g.stroke();
  g.shadowBlur = 0;
  drawText(
    g,
    String(shown.runs),
    { x: cx, y: cy + 2 },
    { font: `800 38px ${FONT}`, color: CONFIG.colors.text },
  );
}

function drawTarget(g: Ctx, x: number, y: number, target: number): void {
  drawFlag(g, { x, y, s: 24 }, CONFIG.colors.gold);
  drawText(
    g,
    String(target),
    { x: x + 22, y: y + 1 },
    { font: `800 22px ${FONT}`, color: CONFIG.colors.gold, align: 'left' },
  );
}

/** One set of stumps: each wicket lost lays one stump down. */
function drawWickets(g: Ctx, at: { x: number; y: number }, wickets: number): void {
  drawStumps(
    g,
    { ...at, s: 52 },
    { fallen: wickets, color: wickets >= CONFIG.wickets ? CONFIG.colors.bad : '#F4ECD8' },
  );
}

/** Five overs of six balls: each ball is a dot that takes the colour of what happened. */
function drawOvers(g: Ctx, rect: Rect, history: Ball[]): void {
  const gap = rect.w / CONFIG.oversPerInnings;
  for (let over = 0; over < CONFIG.oversPerInnings; over += 1) {
    for (let b = 0; b < CONFIG.ballsPerOver; b += 1) {
      const ball = history[over * CONFIG.ballsPerOver + b];
      const x = rect.x + over * gap + 4 + b * ((gap - 14) / (CONFIG.ballsPerOver - 1));
      g.fillStyle = ball ? ballColor(ball) : 'rgba(255,255,255,0.14)';
      g.beginPath();
      g.arc(x, rect.y, ball ? 4.5 : 3.5, 0, TAU);
      g.fill();
    }
  }
}

export function drawBoard(g: Ctx, rect: Rect, shown: Shown): void {
  drawPanel(g, rect);
  drawRing(g, rect.x + 62, rect.y + 56, shown);
  drawTarget(g, rect.x + 124, rect.y + 36, shown.target);
  drawWickets(g, { x: rect.x + rect.w - 56, y: rect.y + 52 }, shown.wickets);
  drawOvers(g, { x: rect.x + 130, y: rect.y + rect.h - 22, w: rect.w - 148, h: 10 }, shown.history);
}
