import { CONFIG } from '../config';
import { sx, sy, type Frame } from './frame';

type Ctx = CanvasRenderingContext2D;
interface Oval {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

function oval(g: Ctx, o: Oval, fill: string): void {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(o.x, o.y, o.rx, o.ry, 0, 0, Math.PI * 2);
  g.fill();
}

/** Thin cracks across the body: none at full health, more with every hammer hit. */
function drawCracks(g: Ctx, at: { x: number; y: number; k: number }, hits: number): void {
  const { x, y, k } = at;
  g.strokeStyle = 'rgba(70, 20, 50, 0.7)';
  g.lineWidth = Math.max(1.5, k * 0.5);
  g.lineCap = 'round';
  g.beginPath();
  if (hits >= 1) {
    g.moveTo(x - 3 * k, y - 4 * k);
    g.lineTo(x - 1 * k, y - 1 * k);
    g.lineTo(x - 3.5 * k, y + 2 * k);
  }
  if (hits >= 2) {
    g.moveTo(x + 4 * k, y - 3.5 * k);
    g.lineTo(x + 2 * k, y);
    g.lineTo(x + 4.5 * k, y + 3 * k);
  }
  g.stroke();
}

/** Ears, legs and a ground shadow, drawn behind the body. */
function drawBack(
  g: Ctx,
  f: Frame,
  spot: { x: number; ground: number },
  body: { cy: number; h: number },
): void {
  const { cy, h: bodyH } = body;
  const { w } = CONFIG.pig;
  const k = f.k;
  const cx = sx(f, spot.x);
  g.fillStyle = 'rgba(0, 0, 0, 0.25)';
  g.beginPath();
  g.ellipse(cx, sy(f, spot.ground), w * 0.5 * k, 1.2 * k, 0, 0, Math.PI * 2);
  g.fill();
  const legY = sy(f, spot.ground - 1.2);
  oval(g, { x: cx - w * 0.28 * k, y: legY, rx: 2.4 * k, ry: 1.8 * k }, CONFIG.colors.pigDark);
  oval(g, { x: cx + w * 0.22 * k, y: legY, rx: 2.4 * k, ry: 1.8 * k }, CONFIG.colors.pigDark);
  oval(
    g,
    { x: cx - w * 0.3 * k, y: cy - bodyH * 0.5 * k, rx: 2.6 * k, ry: 3.2 * k },
    CONFIG.colors.pigDark,
  );
}

/** The piggy bank. `squash` > 0 makes it bounce after a catch; `hits` is how many cracks it has. */
export function drawPig(
  g: Ctx,
  f: Frame,
  spot: { x: number; ground: number },
  look: { hits: number; squash: number },
): void {
  const { w, h } = CONFIG.pig;
  const k = f.k;
  const cx = sx(f, spot.x);
  const bodyH = h * (1 - look.squash * 0.12);
  const cy = sy(f, spot.ground - bodyH * 0.55);
  g.save();
  drawBack(g, f, spot, { cy, h: bodyH });
  oval(g, { x: cx, y: cy, rx: w * 0.5 * k, ry: bodyH * 0.5 * k }, CONFIG.colors.pig);
  oval(g, { x: cx + w * 0.46 * k, y: cy + 0.6 * k, rx: 3.4 * k, ry: 3 * k }, CONFIG.colors.pigDark);
  oval(g, { x: cx + w * 0.5 * k, y: cy + 0.6 * k, rx: 0.5 * k, ry: 0.9 * k }, '#7A1F44');
  oval(g, { x: cx + w * 0.3 * k, y: cy - 1.6 * k, rx: 0.9 * k, ry: 0.9 * k }, '#2A0F26');
  g.fillStyle = '#7A1F44';
  g.fillRect(cx - 2.6 * k, cy - bodyH * 0.5 * k - 0.4 * k, 5.2 * k, 1.1 * k);
  drawCracks(g, { x: cx, y: cy, k }, look.hits);
  g.restore();
}
