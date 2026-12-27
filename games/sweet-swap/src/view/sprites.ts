import { CONFIG } from '../config';
import type { Candy } from '../logic/types';
import { candyPath, polygonPath, shade } from './shape';

const TAU = Math.PI * 2;
const cache = new Map<string, HTMLCanvasElement>();

function bevel(g: CanvasRenderingContext2D, kind: number, r: number, color: string): void {
  const body = g.createLinearGradient(-r, -r, r, r);
  body.addColorStop(0, shade(color, 0.45));
  body.addColorStop(0.5, color);
  body.addColorStop(1, shade(color, -0.4));
  candyPath(g, kind, r);
  g.fillStyle = body;
  g.fill();
  g.save();
  candyPath(g, kind, r);
  g.clip();
  const glow = g.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.05, 0, 0, r * 1.1);
  glow.addColorStop(0, 'rgba(255,255,255,0.55)');
  glow.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  glow.addColorStop(1, 'rgba(0,0,0,0.3)');
  g.fillStyle = glow;
  g.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
  const rim = g.createLinearGradient(0, -r * 0.2, 0, r);
  rim.addColorStop(0, 'rgba(0,0,0,0)');
  rim.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = rim;
  g.fillRect(-r * 1.3, -r * 0.2, r * 2.6, r * 1.4);
  g.restore();
}

function gloss(g: CanvasRenderingContext2D, kind: number, r: number, color: string): void {
  g.save();
  candyPath(g, kind, r);
  g.clip();
  const sheen = g.createLinearGradient(0, -r, 0, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.85)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sheen;
  g.beginPath();
  g.ellipse(-r * 0.2, -r * 0.5, r * 0.62, r * 0.28, -0.35, 0, TAU);
  g.fill();
  g.restore();
  g.save();
  g.translate(-r * 0.42, -r * 0.55);
  g.rotate(Math.PI / 4);
  g.fillStyle = '#FFFFFF';
  g.fillRect(-r * 0.06, -r * 0.06, r * 0.12, r * 0.12);
  g.restore();
  candyPath(g, kind, r);
  g.lineWidth = Math.max(1.5, r * 0.07);
  g.strokeStyle = shade(color, -0.55);
  g.stroke();
  g.save();
  g.scale(0.88, 0.88);
  candyPath(g, kind, r);
  g.lineWidth = Math.max(1, r * 0.05);
  g.strokeStyle = 'rgba(255,255,255,0.22)';
  g.stroke();
  g.restore();
}

function stripes(g: CanvasRenderingContext2D, kind: number, r: number, vertical: boolean): void {
  g.save();
  candyPath(g, kind, r);
  g.clip();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = r * 0.2;
  for (const o of [-0.5, 0, 0.5]) {
    g.beginPath();
    if (vertical) {
      g.moveTo(o * r, -r * 1.2);
      g.lineTo(o * r, r * 1.2);
    } else {
      g.moveTo(-r * 1.2, o * r);
      g.lineTo(r * 1.2, o * r);
    }
    g.stroke();
  }
  g.restore();
}

function wrapper(g: CanvasRenderingContext2D, r: number): void {
  g.strokeStyle = '#FFE9A8';
  g.lineWidth = r * 0.16;
  polygonPath(g, 8, r * 1.3);
  g.stroke();
  g.fillStyle = '#FFD23F';
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * r * 1.15, 0);
    g.lineTo(side * r * 1.5, -r * 0.3);
    g.lineTo(side * r * 1.5, r * 0.3);
    g.closePath();
    g.fill();
  }
}

/** Colour bomb: a dark faceted gem with one coloured wedge per candy colour. */
function bomb(g: CanvasRenderingContext2D, r: number): void {
  const body = g.createLinearGradient(-r, -r, r, r);
  body.addColorStop(0, '#5A4B8F');
  body.addColorStop(1, '#120B26');
  polygonPath(g, 8, r * 1.15);
  g.fillStyle = body;
  g.fill();
  const n = CONFIG.colors.kinds.length;
  CONFIG.colors.kinds.forEach((color, i) => {
    const a0 = (TAU / n) * i - Math.PI / 2;
    const a1 = a0 + TAU / n;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a0) * r * 0.8, Math.sin(a0) * r * 0.8);
    g.lineTo(Math.cos((a0 + a1) / 2) * r * 0.92, Math.sin((a0 + a1) / 2) * r * 0.92);
    g.lineTo(Math.cos(a1) * r * 0.8, Math.sin(a1) * r * 0.8);
    g.closePath();
    g.fill();
  });
  polygonPath(g, 8, r * 1.15);
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = r * 0.1;
  g.lineJoin = 'round';
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.beginPath();
  g.moveTo(-r * 0.7, -r * 0.45);
  g.lineTo(-r * 0.25, -r * 0.85);
  g.lineTo(0, -r * 0.5);
  g.closePath();
  g.fill();
}

function render(candy: Candy, px: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const g = canvas.getContext('2d');
  if (!g) return canvas;
  g.translate(px / 2, px / 2);
  const r = px * 0.34;
  if (candy.special === 'bomb') {
    bomb(g, r);
    return canvas;
  }
  const color = CONFIG.colors.kinds[candy.kind] ?? '#FFFFFF';
  bevel(g, candy.kind, r, color);
  if (candy.special === 'h') stripes(g, candy.kind, r, false);
  if (candy.special === 'v') stripes(g, candy.kind, r, true);
  gloss(g, candy.kind, r, color);
  if (candy.special === 'wrap') wrapper(g, r);
  return canvas;
}

/** A pre-rendered candy image `px` pixels wide; drawn once and reused every frame. */
export function candySprite(candy: Candy, px: number): HTMLCanvasElement {
  const size = Math.max(16, Math.round(px));
  const key = `${candy.kind}:${candy.special}:${size}`;
  let sprite = cache.get(key);
  if (!sprite) {
    sprite = render(candy, size);
    cache.set(key, sprite);
  }
  return sprite;
}
