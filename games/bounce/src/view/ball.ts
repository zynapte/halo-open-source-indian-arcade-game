import { CONFIG } from '../config';
import type { Ball } from '../logic/types';
import { sx, sy, type Frame } from './frame';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** The ball: glossy, stretches when it moves fast and squashes when it lands, eyes follow the steering. */
export function drawBall(g: Ctx, f: Frame, ball: Ball): void {
  const r = CONFIG.radius * f.k;
  const stretch = Math.min(0.16, Math.abs(ball.vy) / 480);
  const wide = 1 + 0.35 * ball.squash - stretch * 0.5;
  const tall = 1 - 0.3 * ball.squash + stretch;
  const x = sx(f, ball.x);
  const y = sy(f, ball.y) + (1 - tall) * r;
  g.save();
  g.translate(x, y);
  g.scale(wide, tall);
  const body = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  body.addColorStop(0, '#FFD08A');
  body.addColorStop(0.55, '#FF8A3D');
  body.addColorStop(1, '#C2410C');
  g.fillStyle = body;
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(80,25,0,0.5)';
  g.lineWidth = Math.max(1, r * 0.1);
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.beginPath();
  g.ellipse(-r * 0.4, -r * 0.5, r * 0.28, r * 0.15, -0.6, 0, TAU);
  g.fill();
  drawEyes(g, r, ball.vx / CONFIG.maxVx, ball.vy);
  g.restore();
}

function drawEyes(g: Ctx, r: number, look: number, vy: number): void {
  for (const side of [-1, 1]) {
    g.fillStyle = '#FFFFFF';
    g.beginPath();
    g.ellipse(side * r * 0.36, -r * 0.05, r * 0.24, r * 0.3, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#1B1030';
    g.beginPath();
    g.arc(
      side * r * 0.36 + look * r * 0.12,
      -r * 0.05 + (vy < 0 ? r * 0.08 : -r * 0.06),
      r * 0.12,
      0,
      TAU,
    );
    g.fill();
  }
}
