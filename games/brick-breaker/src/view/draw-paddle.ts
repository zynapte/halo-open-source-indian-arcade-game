import { CONFIG } from '../config';
import type { Paddle } from '../logic/types';

function drawLaserCannons(g: CanvasRenderingContext2D, p: Paddle, timeMs: number): void {
  const pulse = 0.7 + 0.3 * Math.sin(timeMs * 0.02);
  g.fillStyle = '#64748B';
  g.fillRect(p.x + 6, p.y - 4, 4, 6);
  g.fillRect(p.x + p.w - 10, p.y - 4, 4, 6);

  g.fillStyle = `rgba(239, 68, 68, ${pulse})`;
  g.beginPath();
  g.arc(p.x + 8, p.y - 4, 3, 0, Math.PI * 2);
  g.arc(p.x + p.w - 8, p.y - 4, 3, 0, Math.PI * 2);
  g.fill();
}

export function drawPaddle(
  g: CanvasRenderingContext2D,
  paddle: Paddle,
  laserActive: boolean,
  timeMs: number,
): void {
  g.save();

  // Bottom glow
  g.shadowColor = CONFIG.colors.paddle;
  g.shadowBlur = 12;

  // Main paddle body
  g.fillStyle = CONFIG.colors.paddle;
  g.beginPath();
  g.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 6);
  g.fill();

  // Top highlight
  g.shadowBlur = 0;
  g.fillStyle = CONFIG.colors.paddleAccent;
  g.fillRect(paddle.x + 6, paddle.y + 2, paddle.w - 12, 2.5);

  // Center core
  g.fillStyle = '#FFFFFF';
  g.beginPath();
  g.roundRect(paddle.x + paddle.w / 2 - 10, paddle.y + paddle.h / 2 - 1.5, 20, 3, 1.5);
  g.fill();

  if (laserActive) {
    drawLaserCannons(g, paddle, timeMs);
  }

  g.restore();
}
