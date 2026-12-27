import { drawText, roundRect, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Cell, GameState } from '../logic/game';
import { centreOf, type Layout } from './layout';
import { drawSnake } from './snake';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';
const TAU = Math.PI * 2;

export interface Frame {
  state: GameState;
  /** Positions of the snake one step ago, for smooth movement. */
  prev: Cell[];
  /** 0..1 progress to the next step. */
  t: number;
  clockMs: number;
}

function drawBoard(g: Ctx, layout: Layout, mode: string): void {
  const { board, cell } = layout;
  roundRect(g, { x: board.x - 5, y: board.y - 5, w: board.w + 10, h: board.h + 10 }, 14);
  g.fillStyle = CONFIG.colors.board;
  g.fill();
  for (let y = 0; y < layout.rows; y += 1) {
    for (let x = 0; x < CONFIG.cols; x += 1) {
      g.fillStyle = (x + y) % 2 === 0 ? CONFIG.colors.cellA : CONFIG.colors.cellB;
      g.fillRect(board.x + x * cell, board.y + y * cell, cell, cell);
    }
  }
  g.save();
  g.lineWidth = 3;
  g.strokeStyle = mode === 'portal' ? '#3EE0A0' : CONFIG.colors.wall;
  g.shadowColor = g.strokeStyle;
  g.shadowBlur = 14;
  if (mode === 'portal') g.setLineDash([10, 8]);
  roundRect(g, { x: board.x - 3, y: board.y - 3, w: board.w + 6, h: board.h + 6 }, 12);
  g.stroke();
  g.restore();
}

function drawFood(g: Ctx, layout: Layout, food: Cell, t: number): void {
  const c = centreOf(layout, food);
  const r = layout.cell * 0.34 * (1 + 0.08 * Math.sin(t * 6));
  const glow = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,92,122,0.5)');
  glow.addColorStop(1, 'rgba(255,92,122,0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(c.x, c.y, r * 2.6, 0, TAU);
  g.fill();
  const orb = g.createRadialGradient(c.x - r * 0.35, c.y - r * 0.4, r * 0.1, c.x, c.y, r);
  orb.addColorStop(0, '#FFC2CE');
  orb.addColorStop(0.5, CONFIG.colors.food);
  orb.addColorStop(1, '#A3173A');
  g.fillStyle = orb;
  g.beginPath();
  g.arc(c.x, c.y, r, 0, TAU);
  g.fill();
}

function star(g: Ctx, c: { x: number; y: number }, r: number, rot: number): void {
  g.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = (TAU / 10) * i - Math.PI / 2 + rot;
    const rad = i % 2 === 0 ? r : r * 0.45;
    g.lineTo(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad);
  }
  g.closePath();
}

function drawBonus(g: Ctx, layout: Layout, state: GameState, t: number): void {
  const b = state.bonus;
  if (!b) return;
  const c = centreOf(layout, b);
  const r = layout.cell * 0.46;
  g.save();
  g.shadowColor = CONFIG.colors.bonus;
  g.shadowBlur = 16;
  star(g, c, r, Math.sin(t * 2) * 0.25);
  g.fillStyle = CONFIG.colors.bonus;
  g.fill();
  g.restore();
  g.strokeStyle = 'rgba(231,196,106,0.8)';
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(c.x, c.y, r * 1.45, -Math.PI / 2, -Math.PI / 2 + TAU * (b.msLeft / CONFIG.bonusMs));
  g.stroke();
}

function drawHeader(g: Ctx, layout: Layout, state: GameState): void {
  const { x, y, w } = layout.header;
  drawText(
    g,
    state.score.toLocaleString(),
    { x, y: y + 24 },
    { font: `800 30px ${FONT}`, color: CONFIG.colors.text, align: 'left' },
  );
  drawText(
    g,
    `LENGTH ${state.snake.length}`,
    { x: x + w, y: y + 24 },
    { font: `700 13px ${FONT}`, color: CONFIG.colors.muted, align: 'right' },
  );
}

export interface Scene {
  view: View;
  layout: Layout;
  frame: Frame;
}

export function drawFrame(
  g: Ctx,
  scene: Scene,
  fx: { offset(): { x: number; y: number }; draw(g: Ctx): void },
): void {
  const { view, layout, frame } = scene;
  g.fillStyle = CONFIG.colors.bg;
  g.fillRect(0, 0, view.width, view.height);
  const shake = fx.offset();
  g.save();
  g.translate(shake.x, shake.y);
  drawHeader(g, layout, frame.state);
  drawBoard(g, layout, frame.state.mode);
  const t = frame.clockMs / 1000;
  drawFood(g, layout, frame.state.food, t);
  drawBonus(g, layout, frame.state, t);
  drawSnake(g, layout, frame);
  fx.draw(g);
  g.restore();
}
