import { drawGlow, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import { capacityOf, neighbours, type Cell, type Size } from '../logic/board';

type Ctx = CanvasRenderingContext2D;

export interface Geo {
  x: number;
  y: number;
  cell: number;
  size: Size;
}

const HEADER = 62;
const FOOTER = 44;
const SIDE = 12;

export function geometry(view: View, size: Size): Geo {
  const cell = Math.floor(
    Math.min(
      (view.width - SIDE * 2) / size.cols,
      (view.bottom - view.top - HEADER - FOOTER) / size.rows,
    ),
  );
  return {
    cell,
    size,
    x: Math.floor((view.width - cell * size.cols) / 2),
    y: view.top + HEADER,
  };
}

export const centre = (geo: Geo, index: number): { x: number; y: number } => ({
  x: geo.x + ((index % geo.size.cols) + 0.5) * geo.cell,
  y: geo.y + (Math.floor(index / geo.size.cols) + 0.5) * geo.cell,
});

/** Index of the cell under a screen point, or -1. */
export function cellAt(geo: Geo, px: number, py: number): number {
  const col = Math.floor((px - geo.x) / geo.cell);
  const row = Math.floor((py - geo.y) / geo.cell);
  if (col < 0 || row < 0 || col >= geo.size.cols || row >= geo.size.rows) return -1;
  return row * geo.size.cols + col;
}

export function drawGrid(ctx: Ctx, geo: Geo): void {
  const w = geo.cell * geo.size.cols;
  const h = geo.cell * geo.size.rows;
  ctx.save();
  ctx.strokeStyle = CONFIG.colors.grid;
  ctx.lineWidth = 1.5;
  ctx.shadowColor = CONFIG.colors.grid;
  ctx.shadowBlur = 6;
  ctx.beginPath();
  for (let c = 0; c <= geo.size.cols; c++) {
    ctx.moveTo(geo.x + c * geo.cell, geo.y);
    ctx.lineTo(geo.x + c * geo.cell, geo.y + h);
  }
  for (let r = 0; r <= geo.size.rows; r++) {
    ctx.moveTo(geo.x, geo.y + r * geo.cell);
    ctx.lineTo(geo.x + w, geo.y + r * geo.cell);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawOrb(ctx: Ctx, at: { x: number; y: number }, r: number, color: string): void {
  ctx.save();
  const g = ctx.createRadialGradient(at.x - r * 0.35, at.y - r * 0.4, r * 0.1, at.x, at.y, r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.35, color);
  g.addColorStop(1, color);
  drawGlow(ctx, at, { from: r * 0.8, to: r * 1.6, inner: `${color}80`, outer: `${color}00` });
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const SPOTS: [number, number][][] = [
  [[0, 0]],
  [
    [-0.17, 0],
    [0.17, 0],
  ],
  [
    [-0.17, 0.12],
    [0.17, 0.12],
    [0, -0.17],
  ],
  [
    [-0.17, -0.17],
    [0.17, -0.17],
    [-0.17, 0.17],
    [0.17, 0.17],
  ],
];

/** Orbs inside one cell: floating gently, and pulsing when one orb from exploding. */
function drawCell(
  ctx: Ctx,
  scene: { geo: Geo; cells: readonly Cell[]; time: number },
  index: number,
): void {
  const { geo, cells, time } = scene;
  const cell = cells[index] as Cell;
  if (cell.count === 0) return;
  const spots = SPOTS[Math.min(cell.count, 4) - 1] as [number, number][];
  const critical = cell.count === capacityOf(geo.size, index) - 1;
  const base = geo.cell * (cell.count === 1 ? 0.3 : 0.22);
  const pulse = critical ? 1 + 0.08 * Math.sin(time / 110) : 1;
  const c = centre(geo, index);
  const color = CONFIG.playerColors[cell.owner] ?? CONFIG.colors.text;
  spots.forEach(([dx, dy], i) => {
    const wobble =
      Math.sin(time / (critical ? 90 : 450) + i * 2 + index) * geo.cell * (critical ? 0.035 : 0.02);
    drawOrb(ctx, { x: c.x + dx * geo.cell + wobble, y: c.y + dy * geo.cell }, base * pulse, color);
  });
}

export function drawOrbs(ctx: Ctx, geo: Geo, cells: readonly Cell[], time: number): void {
  for (let i = 0; i < cells.length; i++) drawCell(ctx, { geo, cells, time }, i);
}

/** Orbs flying from each exploding cell into its neighbours, plus a burst ring. */
export function drawFlight(
  ctx: Ctx,
  geo: Geo,
  burst: number[],
  look: { color: string; t: number },
): void {
  const e = 1 - (1 - look.t) ** 3;
  for (const from of burst) {
    const a = centre(geo, from);
    ctx.save();
    ctx.globalAlpha = 1 - look.t;
    ctx.strokeStyle = look.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(a.x, a.y, geo.cell * (0.2 + 0.45 * look.t), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    for (const n of neighbours(geo.size, from)) {
      const b = centre(geo, n);
      drawOrb(
        ctx,
        { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e },
        geo.cell * 0.2,
        look.color,
      );
    }
  }
}
