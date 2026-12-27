import type { Brick } from '../logic/types';

function drawBrickCracks(g: CanvasRenderingContext2D, b: Brick): void {
  g.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(b.x + b.w * 0.2, b.y + b.h * 0.8);
  g.lineTo(b.x + b.w * 0.45, b.y + b.h * 0.4);
  g.lineTo(b.x + b.w * 0.75, b.y + b.h * 0.6);
  g.stroke();
}

function drawMetalRivets(g: CanvasRenderingContext2D, b: Brick): void {
  g.fillStyle = '#CBD5E1';
  g.beginPath();
  g.arc(b.x + 5, b.y + b.h / 2, 2, 0, Math.PI * 2);
  g.arc(b.x + b.w - 5, b.y + b.h / 2, 2, 0, Math.PI * 2);
  g.fill();
}

function drawBombCore(g: CanvasRenderingContext2D, b: Brick, timeMs: number): void {
  const pulse = 0.7 + 0.3 * Math.sin(timeMs * 0.01 + b.id);
  g.fillStyle = `rgba(255, 255, 255, ${pulse})`;
  g.beginPath();
  g.arc(b.x + b.w / 2, b.y + b.h / 2, 3.5, 0, Math.PI * 2);
  g.fill();
}

function drawPowerupIcon(g: CanvasRenderingContext2D, b: Brick): void {
  g.fillStyle = '#FFFFFF';
  g.font = 'bold 11px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('?', b.x + b.w / 2, b.y + b.h / 2);
}

export function drawBricks(g: CanvasRenderingContext2D, bricks: Brick[], timeMs: number): void {
  g.save();
  for (const b of bricks) {
    if (b.hp <= 0) continue;

    g.fillStyle = b.color;
    g.beginPath();
    g.roundRect(b.x, b.y, b.w, b.h, 3);
    g.fill();

    // Top highlight bevel
    g.fillStyle = 'rgba(255, 255, 255, 0.25)';
    g.fillRect(b.x + 2, b.y + 1, b.w - 4, 3);

    // Bottom shadow bevel
    g.fillStyle = 'rgba(0, 0, 0, 0.3)';
    g.fillRect(b.x + 2, b.y + b.h - 3, b.w - 4, 2);

    if (b.type === 'metal') {
      drawMetalRivets(g, b);
    } else if (b.type === 'bomb') {
      drawBombCore(g, b, timeMs);
    } else if (b.powerup && b.type === 'powerup') {
      drawPowerupIcon(g, b);
    }

    if (b.hp < b.maxHp && b.type !== 'metal') {
      drawBrickCracks(g, b);
    }
  }
  g.restore();
}
