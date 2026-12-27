import type { View } from '@halo/game-utils';
import type { WallSplatter } from '../logic/types';

type Ctx = CanvasRenderingContext2D;

function drawGrid(g: Ctx, width: number, height: number): void {
  g.save();
  g.strokeStyle = 'rgba(255, 255, 255, 0.025)';
  g.lineWidth = 1;
  const colW = width / 6;
  for (let x = colW; x < width; x += colW) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, height);
    g.stroke();
  }
  const rowH = height / 10;
  for (let y = rowH; y < height; y += rowH) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(width, y);
    g.stroke();
  }
  g.restore();
}

function drawSplatters(g: Ctx, splatters: readonly WallSplatter[]): void {
  for (const s of splatters) {
    if (s.alpha <= 0.01) continue;
    g.save();
    g.globalAlpha = s.alpha;
    g.fillStyle = s.color;
    g.beginPath();
    if (s.points.length > 0) {
      g.moveTo(s.x + s.points[0]!.x, s.y + s.points[0]!.y);
      for (let i = 1; i < s.points.length; i += 1) {
        g.lineTo(s.x + s.points[i]!.x, s.y + s.points[i]!.y);
      }
    } else {
      g.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    }
    g.closePath();
    g.fill();
    g.restore();
  }
}

export function drawDojo(g: Ctx, view: View, splatters: readonly WallSplatter[]): void {
  const { width, height } = view;
  const bg = g.createRadialGradient(
    width / 2,
    height * 0.45,
    width * 0.1,
    width / 2,
    height * 0.45,
    width * 0.85,
  );
  bg.addColorStop(0, '#151928');
  bg.addColorStop(0.65, '#0C0E17');
  bg.addColorStop(1, '#06070B');

  g.fillStyle = bg;
  g.fillRect(0, 0, width, height);

  drawGrid(g, width, height);
  drawSplatters(g, splatters);
}
