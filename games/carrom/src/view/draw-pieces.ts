import { COLORS } from '../config';
import { rotateVec } from '../logic/frame';
import type { CarromPiece } from '../logic/physics';
import { pixelScale, SpriteCache } from './cache';

type Ctx = CanvasRenderingContext2D;

interface Skin {
  light: string;
  mid: string;
  dark: string;
  edge: string;
}

const SKINS: Record<CarromPiece['kind'], Skin> = {
  white: { light: '#FFFFFF', mid: COLORS.whiteCoin, dark: COLORS.whiteEdge, edge: '#9B9280' },
  black: { light: '#4B4752', mid: COLORS.blackCoin, dark: COLORS.blackEdge, edge: '#0C0A0F' },
  queen: { light: '#E84554', mid: COLORS.queen, dark: '#80131E', edge: '#4E0A12' },
  striker: { light: '#FFFFFF', mid: '#F8F5EC', dark: '#DFD8C7', edge: '#9C9381' },
};

function disc(g: Ctx, x: number, y: number, r: number): void {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
}

function body(g: Ctx, p: CarromPiece, r: number): void {
  const skin = SKINS[p.kind];
  const fill = g.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
  fill.addColorStop(0, skin.light);
  fill.addColorStop(0.55, skin.mid);
  fill.addColorStop(1, skin.dark);
  disc(g, p.x, p.y, r);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = skin.edge;
  g.stroke();
}

function decoration(g: Ctx, p: CarromPiece, r: number): void {
  g.lineWidth = 1;
  if (p.kind === 'queen') {
    disc(g, p.x, p.y, r * 0.6);
    g.strokeStyle = '#F0D597';
    g.stroke();
    disc(g, p.x, p.y, r * 0.22);
    g.fillStyle = '#F0D597';
    g.fill();
  } else if (p.kind === 'striker') {
    disc(g, p.x, p.y, r * 0.72);
    g.strokeStyle = '#C52834';
    g.lineWidth = 1.6;
    g.stroke();
    disc(g, p.x, p.y, r * 0.44);
    g.strokeStyle = '#C52834';
    g.lineWidth = 1.2;
    g.stroke();
    disc(g, p.x, p.y, r * 0.22);
    g.fillStyle = '#C52834';
    g.fill();
  } else {
    disc(g, p.x, p.y, r * 0.62);
    g.strokeStyle = p.kind === 'white' ? 'rgba(90,80,60,0.45)' : 'rgba(255,255,255,0.18)';
    g.stroke();
    disc(g, p.x, p.y, r * 0.3);
    g.stroke();
  }
}

function glint(g: Ctx, p: CarromPiece, r: number): void {
  g.fillStyle = 'rgba(255,255,255,0.38)';
  g.beginPath();
  g.ellipse(p.x - r * 0.3, p.y - r * 0.42, r * 0.34, r * 0.16, -0.6, 0, Math.PI * 2);
  g.fill();
}

export interface PieceOptions {
  /** Screen rotation of the board; keeps shadows falling toward the bottom right on screen. */
  angle: number;
  /** Highlight coins of this colour (the shooter's own coins). */
  glow: CarromPiece['kind'] | null;
  clockMs: number;
}

const sprites = new SpriteCache();
const PAD = 2;

/** One pre-rendered coin (gradient, grooves, glint) per colour and zoom; it is only scaled and moved each frame. */
function spriteFor(g: Ctx, p: CarromPiece): { image: HTMLCanvasElement; half: number } {
  const res = pixelScale(g);
  const half = p.radius + PAD;
  const key = `${p.kind}|${Math.round(p.radius)}|${Math.round(res * 100)}`;
  const image = sprites.get(key, { w: half * 2 * res, h: half * 2 * res }, (sg) => {
    sg.scale(res, res);
    const at = { ...p, x: half, y: half };
    body(sg, at, p.radius);
    decoration(sg, at, p.radius);
    glint(sg, at, p.radius);
  });
  return { image, half };
}

export function drawPiece(g: Ctx, p: CarromPiece, opts: PieceOptions): void {
  if (p.pocketed && p.sinkScale <= 0.02) return;
  const k = Math.max(0.05, p.sinkScale);
  const r = p.radius * k;
  const off = rotateVec({ x: 2.2, y: 3.4 }, -opts.angle);
  g.globalAlpha = p.pocketed ? p.sinkScale : 1;
  disc(g, p.x + off.x, p.y + off.y, r);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fill();
  if (opts.glow === p.kind && !p.pocketed) {
    const pulse = 0.55 + 0.25 * Math.sin(opts.clockMs / 280);
    disc(g, p.x, p.y, r + 4);
    g.strokeStyle = `rgba(229,191,112,${pulse})`;
    g.lineWidth = 2.5;
    g.stroke();
  }
  const { image, half } = spriteFor(g, p);
  g.drawImage(image, p.x - half * k, p.y - half * k, half * 2 * k, half * 2 * k);
  g.globalAlpha = 1;
}

export function drawPieces(g: Ctx, pieces: readonly CarromPiece[], opts: PieceOptions): void {
  for (const p of pieces) drawPiece(g, p, opts);
}
