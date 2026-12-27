import { CONFIG } from '../config';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const SHAPES = 8;

export const symbolColor = (symbol: number): string =>
  CONFIG.palette[(symbol + Math.floor(symbol / SHAPES) * 3) % CONFIG.palette.length] ?? '#FFFFFF';

function polygon(g: Ctx, sides: number, r: number, rot: number): void {
  g.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = (TAU / sides) * i + rot;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
}

function star(g: Ctx, r: number): void {
  g.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = (TAU / 10) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  g.closePath();
}

function shapePath(g: Ctx, shape: number, r: number): void {
  if (shape === 0) {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
  } else if (shape === 1) polygon(g, 3, r * 1.1, -Math.PI / 2);
  else if (shape === 2) {
    g.beginPath();
    g.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7, r * 0.3);
  } else if (shape === 3) polygon(g, 6, r, 0);
  else if (shape === 4) star(g, r * 1.1);
  else if (shape === 5) polygon(g, 4, r * 1.15, 0);
  else if (shape === 6) {
    const t = r * 0.38;
    g.beginPath();
    g.rect(-t, -r, t * 2, r * 2);
    g.rect(-r, -t, r * 2, t * 2);
  } else {
    g.beginPath();
    g.arc(0, 0, r, 0.5, TAU - 0.5);
    g.arc(r * 0.45, 0, r * 0.78, TAU - 0.9, 0.9, true);
  }
}

/** A glossy gem-like symbol centred on (0, 0). Symbols 0-15 are 8 shapes in 2 colourways. */
export function drawSymbol(g: Ctx, symbol: number, r: number): void {
  const color = symbolColor(symbol);
  const body = g.createLinearGradient(-r, -r, r, r);
  body.addColorStop(0, '#FFFFFF');
  body.addColorStop(0.25, color);
  body.addColorStop(1, '#1A1030');
  shapePath(g, symbol % SHAPES, r);
  g.fillStyle = body;
  g.fill('evenodd');
  g.lineWidth = Math.max(1.5, r * 0.08);
  g.strokeStyle = 'rgba(20,10,50,0.6)';
  g.stroke();
}
