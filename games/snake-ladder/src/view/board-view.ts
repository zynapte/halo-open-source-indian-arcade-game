import { roundRect, type Rect, type View } from '@halo/game-utils';
import { drawText } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Board, Link } from '../logic/board';
import type { Spot } from '../mover';
import { drawBody, drawHead, PALETTES, type Palette } from './snake-art';
import { buildSpine } from './snake-spine';

type Ctx = CanvasRenderingContext2D;

export interface Geometry {
  board: Rect;
  cell: number;
}

const SIDE = 12;
const HEADER = 48;

export function boardGeometry(view: View): Geometry {
  const cell = Math.floor(
    Math.min(
      (view.width - SIDE * 2) / CONFIG.size,
      (view.bottom - view.top - HEADER - 170) / CONFIG.size,
    ),
  );
  const size = cell * CONFIG.size;
  return {
    cell,
    board: { x: Math.floor((view.width - size) / 2), y: view.top + HEADER, w: size, h: size },
  };
}

/** Pixel centre of a (fractional) board cell; row 0 is the bottom row. */
export function centre(geo: Geometry, spot: Spot): { x: number; y: number } {
  return {
    x: geo.board.x + (spot.col + 0.5) * geo.cell,
    y: geo.board.y + geo.board.h - (spot.row + 0.5) * geo.cell,
  };
}

export function drawCells(ctx: Ctx, geo: Geometry, cellOf: (n: number) => Spot): void {
  roundRect(
    ctx,
    { x: geo.board.x - 4, y: geo.board.y - 4, w: geo.board.w + 8, h: geo.board.h + 8 },
    12,
  );
  ctx.fillStyle = CONFIG.colors.border;
  ctx.fill();
  for (let n = 1; n <= CONFIG.last; n++) {
    const c = centre(geo, cellOf(n));
    const spot = cellOf(n);
    ctx.fillStyle = (spot.col + spot.row) % 2 === 0 ? CONFIG.colors.cellA : CONFIG.colors.cellB;
    ctx.fillRect(c.x - geo.cell / 2, c.y - geo.cell / 2, geo.cell, geo.cell);
    drawText(
      ctx,
      String(n),
      { x: c.x - geo.cell / 2 + 3, y: c.y - geo.cell / 2 + 8 },
      {
        font: `600 ${Math.max(8, Math.round(geo.cell * 0.26))}px Inter, system-ui, sans-serif`,
        color: 'rgba(169,155,203,0.7)',
        align: 'left',
      },
    );
  }
}

function drawLadder(ctx: Ctx, geo: Geometry, a: Spot, b: Spot): void {
  const p = centre(geo, a);
  const q = centre(geo, b);
  const len = Math.hypot(q.x - p.x, q.y - p.y);
  const nx = (-(q.y - p.y) / len) * geo.cell * 0.14;
  const ny = ((q.x - p.x) / len) * geo.cell * 0.14;
  ctx.strokeStyle = CONFIG.colors.ladder;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x + nx, p.y + ny);
  ctx.lineTo(q.x + nx, q.y + ny);
  ctx.moveTo(p.x - nx, p.y - ny);
  ctx.lineTo(q.x - nx, q.y - ny);
  const rungs = Math.max(2, Math.round(len / (geo.cell * 0.45)));
  for (let i = 1; i < rungs; i++) {
    const t = i / rungs;
    const x = p.x + (q.x - p.x) * t;
    const y = p.y + (q.y - p.y) * t;
    ctx.moveTo(x + nx, y + ny);
    ctx.lineTo(x - nx, y - ny);
  }
  ctx.stroke();
}

export interface Strike {
  /** Square the biting snake's head sits on. */
  head: number;
  /** 0..1 intensity; peaks at the bite then fades. */
  amount: number;
}

export interface LinkScene {
  geo: Geometry;
  board: Board;
  cellOf: (n: number) => Spot;
  /** Seconds since the run began; animates the snakes. */
  time: number;
  strike: Strike | null;
}

function drawSnake(ctx: Ctx, scene: LinkScene, link: Link, index: number): void {
  const { geo, cellOf, time, strike } = scene;
  const spine = buildSpine({
    head: centre(geo, cellOf(link.from)),
    tail: centre(geo, cellOf(link.to)),
    cell: geo.cell,
    time,
    phase: index * 1.9,
  });
  const palette = PALETTES[index % PALETTES.length] as Palette;
  drawBody(ctx, spine, palette);
  const amount = strike?.head === link.from ? strike.amount : 0;
  drawHead(ctx, spine, palette, { time, strike: amount, seed: index });
}

export function drawLinks(ctx: Ctx, scene: LinkScene): void {
  const { geo, board, cellOf } = scene;
  ctx.save();
  ctx.globalAlpha = 0.9;
  board.ladders.forEach((l: Link) => drawLadder(ctx, geo, cellOf(l.from), cellOf(l.to)));
  ctx.globalAlpha = 1;
  board.snakes.forEach((s: Link, i: number) => drawSnake(ctx, scene, s, i));
  ctx.restore();
}
