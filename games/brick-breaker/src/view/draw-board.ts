import { CONFIG, FIELD } from '../config';

function drawGrid(g: CanvasRenderingContext2D): void {
  g.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  g.lineWidth = 1;
  const step = 40;
  for (let x = step; x < CONFIG.viewWidth; x += step) {
    g.beginPath();
    g.moveTo(x, 40);
    g.lineTo(x, FIELD.height);
    g.stroke();
  }
  for (let y = 40 + step; y < FIELD.height; y += step) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(CONFIG.viewWidth, y);
    g.stroke();
  }
}

function drawFloorShield(g: CanvasRenderingContext2D, timeMs: number): void {
  const pulse = 0.6 + 0.4 * Math.sin(timeMs * 0.008);
  g.strokeStyle = CONFIG.colors.shield;
  g.lineWidth = 4;
  g.globalAlpha = pulse;
  g.beginPath();
  g.moveTo(10, FIELD.height - 20);
  g.lineTo(CONFIG.viewWidth - 10, FIELD.height - 20);
  g.stroke();

  g.strokeStyle = 'rgba(16, 185, 129, 0.3)';
  g.lineWidth = 10;
  g.stroke();
}

export function drawBoard(g: CanvasRenderingContext2D, shield: boolean, timeMs: number): void {
  g.fillStyle = CONFIG.colors.bg;
  g.fillRect(0, 0, CONFIG.viewWidth, FIELD.height);

  g.save();
  drawGrid(g);

  g.strokeStyle = CONFIG.colors.wall;
  g.lineWidth = 4;
  g.strokeRect(8, 40, CONFIG.viewWidth - 16, FIELD.height - 40);

  if (shield) {
    drawFloorShield(g, timeMs);
  }
  g.restore();
}
