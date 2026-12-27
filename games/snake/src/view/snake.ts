import { CONFIG } from '../config';
import type { Cell } from '../logic/game';
import { DELTA } from '../logic/game';
import type { Frame } from './draw';
import { centreOf, type Layout } from './layout';

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };
const TAU = Math.PI * 2;

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Body colour from head (bright mint) to tail (deep emerald). */
function bodyColor(t: number): string {
  const a = hex(CONFIG.colors.head);
  const b = hex(CONFIG.colors.tail);
  return `rgb(${a.map((v, i) => Math.round(mix(v, b[i] ?? v, t))).join(',')})`;
}

/** Smoothly interpolated screen positions of every segment. A jump across the portal edge is not slid. */
function positions(layout: Layout, frame: Frame): Pt[] {
  const { snake } = frame.state;
  const { prev, t } = frame;
  return snake.map((cell, i) => {
    const before = prev[Math.min(i, prev.length - 1)] ?? cell;
    const far = Math.abs(before.x - cell.x) + Math.abs(before.y - cell.y) > 1;
    const a = centreOf(layout, far ? cell : before);
    const b = centreOf(layout, cell);
    return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) };
  });
}

function drawBody(g: Ctx, pts: Pt[], width: number): void {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let i = pts.length - 1; i > 0; i -= 1) {
    const a = pts[i] as Pt;
    const b = pts[i - 1] as Pt;
    if (Math.hypot(a.x - b.x, a.y - b.y) > width * 3) continue;
    const taper = 1 - 0.28 * (i / pts.length);
    g.strokeStyle = bodyColor(i / pts.length);
    g.lineWidth = width * taper;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
}

function drawShine(g: Ctx, pts: Pt[], width: number): void {
  g.strokeStyle = 'rgba(255,255,255,0.22)';
  g.lineWidth = width * 0.22;
  g.lineCap = 'round';
  for (let i = pts.length - 1; i > 0; i -= 1) {
    const a = pts[i] as Pt;
    const b = pts[i - 1] as Pt;
    if (Math.hypot(a.x - b.x, a.y - b.y) > width * 3) continue;
    g.beginPath();
    g.moveTo(a.x - width * 0.14, a.y - width * 0.18);
    g.lineTo(b.x - width * 0.14, b.y - width * 0.18);
    g.stroke();
  }
}

function drawHead(g: Ctx, at: Pt, frame: Frame, cell: number): void {
  const d = DELTA[frame.state.dir];
  const r = cell * 0.5;
  g.save();
  g.translate(at.x, at.y);
  g.rotate(Math.atan2(d.y, d.x));
  const flick = Math.max(0, Math.sin(frame.clockMs / 260) - 0.6) / 0.4;
  if (flick > 0.05) {
    g.strokeStyle = '#FF5C7A';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(r * 0.9, 0);
    g.lineTo(r * (1.5 + flick * 0.5), 0);
    g.moveTo(r * (1.5 + flick * 0.5), 0);
    g.lineTo(r * (1.8 + flick * 0.5), -r * 0.22);
    g.moveTo(r * (1.5 + flick * 0.5), 0);
    g.lineTo(r * (1.8 + flick * 0.5), r * 0.22);
    g.stroke();
  }
  const skin = g.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.1, 0, 0, r);
  skin.addColorStop(0, '#E8FFF5');
  skin.addColorStop(1, CONFIG.colors.head);
  g.fillStyle = skin;
  g.beginPath();
  g.ellipse(0, 0, r * 1.02, r * 0.9, 0, 0, TAU);
  g.fill();
  for (const side of [-1, 1]) {
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.arc(r * 0.35, side * r * 0.42, r * 0.26, 0, TAU);
    g.fill();
    g.fillStyle = '#0B0620';
    g.beginPath();
    g.arc(r * 0.42, side * r * 0.42, r * 0.13, 0, TAU);
    g.fill();
  }
  g.restore();
}

/** The snake as one smooth, glossy tube with a head that has eyes and a flicking tongue. */
export function drawSnake(g: Ctx, layout: Layout, frame: Frame): void {
  const pts = positions(layout, frame);
  const width = layout.cell * 0.78;
  g.save();
  g.shadowColor = 'rgba(31,184,133,0.55)';
  g.shadowBlur = 14;
  drawBody(g, pts, width);
  g.restore();
  drawShine(g, pts, width);
  if (frame.state.alive || frame.state.deathReason === 'self')
    drawHead(g, pts[0] as Pt, frame, layout.cell);
}

export type { Cell };
