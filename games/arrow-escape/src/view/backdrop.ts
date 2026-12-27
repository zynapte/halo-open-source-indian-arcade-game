import { PALETTE } from '../config';
import type { BoardLayout } from './layout';

interface Orb {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly rgb: string;
}

const ORBS: readonly Orb[] = [
  { x: 0.15, y: 0.2, r: 0.7, rgb: '245,158,11' },
  { x: 0.85, y: 0.55, r: 0.7, rgb: '6,182,212' },
  { x: 0.35, y: 0.95, r: 0.6, rgb: '139,92,246' },
];

const DOT_GAP = 28;

function drawColorOrbs(g: CanvasRenderingContext2D, w: number, h: number): void {
  for (const o of ORBS) {
    const cx = w * o.x;
    const cy = h * o.y;
    const r = Math.max(w, h) * o.r;
    const glow = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, `rgba(${o.rgb},0.15)`);
    glow.addColorStop(1, `rgba(${o.rgb},0)`);
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
  }
}

function drawBoardBackdropSpotlight(g: CanvasRenderingContext2D, board: BoardLayout): void {
  const cx = board.boardX + board.boardW / 2;
  const cy = board.boardY + board.boardH / 2;
  const maxR = Math.max(board.boardW, board.boardH) * 0.9;

  const spotlight = g.createRadialGradient(cx, cy, 10, cx, cy, maxR);
  spotlight.addColorStop(0, 'rgba(6, 182, 212, 0.08)');
  spotlight.addColorStop(0.65, 'rgba(139, 92, 246, 0.03)');
  spotlight.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = spotlight;
  g.fillRect(cx - maxR, cy - maxR, maxR * 2, maxR * 2);
}

function paintAtmosphere(
  g: CanvasRenderingContext2D,
  view: { width: number; height: number },
  board: BoardLayout,
): void {
  const { width: w, height: h } = view;

  // Base Midnight Gradient
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, PALETTE.bgTop);
  bg.addColorStop(1, PALETTE.bgBottom);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  drawColorOrbs(g, w, h);

  // Micro Canvas Grid Dots
  g.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = DOT_GAP / 2; y < h; y += DOT_GAP) {
    for (let x = DOT_GAP / 2; x < w; x += DOT_GAP) g.fillRect(x, y, 1.5, 1.5);
  }

  // Radial Vignette
  const vig = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.85);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.52)');
  g.fillStyle = vig;
  g.fillRect(0, 0, w, h);

  drawBoardBackdropSpotlight(g, board);
}

let cache: { key: string; canvas: HTMLCanvasElement } | null = null;

/**
 * Deep gradient, chromatic orbs, fine dot grid, vignette and board spotlight. Painted once into an
 * off-screen canvas: these full-screen fills are too costly to repeat every frame.
 */
export function drawAtmosphere(
  g: CanvasRenderingContext2D,
  view: { width: number; height: number },
  board: BoardLayout,
): void {
  const { width: w, height: h } = view;
  const scale = g.getTransform().a || 1;
  const key = [w, h, scale, board.boardX, board.boardY, board.boardW, board.boardH].join();
  if (cache?.key !== key) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
    const off = canvas.getContext('2d');
    if (!off) return paintAtmosphere(g, view, board);
    off.scale(scale, scale);
    paintAtmosphere(off, view, board);
    cache = { key, canvas };
  }
  g.drawImage(cache.canvas, 0, 0, w, h);
}
