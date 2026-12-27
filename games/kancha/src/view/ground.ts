import type { View } from '@halo/game-utils';
import { arena, CONFIG } from '../config';
import type { Scale } from './draw';

const TAU = Math.PI * 2;
const SPECKLES = 1400;
const PEBBLES = 40;

let cache: { key: string; canvas: HTMLCanvasElement } | null = null;

/** Tiny deterministic generator so the dirt looks the same every time. */
function seeded(): () => number {
  let s = 12345;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function paintTexture(c: HTMLCanvasElement, s: Scale): void {
  const g = c.getContext('2d');
  if (!g) return;
  const rand = seeded();
  const w = CONFIG.width * s.k;
  const h = arena.height * s.k;
  g.fillStyle = CONFIG.colors.dirt;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < SPECKLES; i += 1) {
    g.fillStyle = rand() > 0.5 ? 'rgba(255,230,180,0.07)' : 'rgba(0,0,0,0.14)';
    g.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
  }
  for (let i = 0; i < PEBBLES; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const r = s.k * (0.12 + rand() * 0.22);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath();
    g.ellipse(x + r * 0.3, y + r * 0.35, r, r * 0.8, 0, 0, TAU);
    g.fill();
    g.fillStyle = `rgba(${150 + rand() * 40},${125 + rand() * 30},${90 + rand() * 20},0.4)`;
    g.beginPath();
    g.ellipse(x, y, r, r * 0.8, 0, 0, TAU);
    g.fill();
  }
}

function texture(s: Scale): HTMLCanvasElement {
  const key = `${s.k.toFixed(2)}:${arena.height}`;
  if (cache?.key === key) return cache.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(CONFIG.width * s.k);
  canvas.height = Math.ceil(arena.height * s.k);
  paintTexture(canvas, s);
  cache = { key, canvas };
  return canvas;
}

function groove(g: CanvasRenderingContext2D, s: Scale): void {
  const { ring } = CONFIG;
  const cx = s.x + ring.x * s.k;
  const cy = s.y + ring.y * s.k;
  const r = ring.radius * s.k;
  const stroke = (color: string, width: number, dx: number, dy: number): void => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.arc(cx + dx, cy + dy, r, 0, TAU);
    g.stroke();
  };
  stroke('rgba(0,0,0,0.55)', s.k * 1.3, -s.k * 0.2, -s.k * 0.25);
  stroke(CONFIG.colors.ring, s.k * 0.7, 0, 0);
  stroke('rgba(255,255,255,0.35)', s.k * 0.25, s.k * 0.35, s.k * 0.4);
}

/** Sky, a speckled dirt court with a lit centre and vignette, and the engraved ring. */
export function drawGround(g: CanvasRenderingContext2D, view: View, s: Scale): void {
  const sky = g.createLinearGradient(0, 0, 0, view.height);
  sky.addColorStop(0, CONFIG.colors.bgTop);
  sky.addColorStop(1, CONFIG.colors.bg);
  g.fillStyle = sky;
  g.fillRect(0, 0, view.width, view.height);
  g.drawImage(texture(s), s.x, s.y);
  const { ring } = CONFIG;
  const cx = s.x + ring.x * s.k;
  const cy = s.y + ring.y * s.k;
  const lit = g.createRadialGradient(cx, cy, 0, cx, cy, ring.radius * s.k * 1.2);
  lit.addColorStop(0, 'rgba(255,225,170,0.16)');
  lit.addColorStop(1, 'rgba(255,225,170,0)');
  g.fillStyle = lit;
  g.fillRect(s.x, s.y, CONFIG.width * s.k, arena.height * s.k);
  const edge = g.createRadialGradient(
    view.width / 2,
    s.y + (arena.height * s.k) / 2,
    s.k * 40,
    view.width / 2,
    s.y + (arena.height * s.k) / 2,
    s.k * 95,
  );
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(0,0,0,0.45)');
  g.fillStyle = edge;
  g.fillRect(s.x, s.y, CONFIG.width * s.k, arena.height * s.k);
  groove(g, s);
}
