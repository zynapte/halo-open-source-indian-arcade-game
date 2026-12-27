import { CONFIG, FIELD } from '../config';
import type { GameState } from '../logic/types';

/** Spare lives as small paddles, one per life (no heart icons). */
function drawLives(g: CanvasRenderingContext2D, lives: number): void {
  const w = 26;
  const gap = 6;
  for (let i = 0; i < Math.max(0, lives); i += 1) {
    const x = CONFIG.viewWidth - 16 - (i + 1) * w - i * gap;
    g.fillStyle = CONFIG.colors.paddle;
    g.shadowColor = CONFIG.colors.paddle;
    g.shadowBlur = 6;
    g.beginPath();
    g.roundRect(x, 18, w, 8, 4);
    g.fill();
    g.shadowBlur = 0;
  }
}

function drawLevelBadge(g: CanvasRenderingContext2D, levelIndex: number): void {
  g.fillStyle = 'rgba(6, 182, 212, 0.15)';
  g.strokeStyle = '#06B6D4';
  g.lineWidth = 1;
  g.beginPath();
  g.roundRect(14, 12, 64, 22, 11);
  g.fill();
  g.stroke();

  g.fillStyle = '#67E8F9';
  g.font = 'bold 11px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(`LVL ${levelIndex + 1}`, 46, 23);
}

function drawScore(g: CanvasRenderingContext2D, score: number, streak: number): void {
  g.fillStyle = '#F8FAFC';
  g.font = 'bold 18px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(score.toLocaleString(), CONFIG.viewWidth / 2, 22);

  if (streak >= 3) {
    g.fillStyle = '#F59E0B';
    g.font = 'bold 10px sans-serif';
    g.fillText(`STREAK x${streak}`, CONFIG.viewWidth / 2, 35);
  }
}

function drawCenterBanner(g: CanvasRenderingContext2D, text: string, sub: string): void {
  g.save();
  g.fillStyle = 'rgba(10, 12, 22, 0.75)';
  g.fillRect(0, FIELD.height / 2 - 40, CONFIG.viewWidth, 80);

  g.fillStyle = '#F8FAFC';
  g.font = 'bold 22px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, CONFIG.viewWidth / 2, FIELD.height / 2 - 10);

  g.fillStyle = '#94A3B8';
  g.font = '13px sans-serif';
  g.fillText(sub, CONFIG.viewWidth / 2, FIELD.height / 2 + 18);
  g.restore();
}

export function drawHud(g: CanvasRenderingContext2D, state: GameState): void {
  g.save();
  drawLevelBadge(g, state.levelIndex);
  drawScore(g, state.score, state.streak);
  drawLives(g, state.lives);

  if (state.status === 'ready') {
    drawCenterBanner(g, 'READY', 'Tap or press Space to launch');
  } else if (state.status === 'game_over') {
    drawCenterBanner(g, 'GAME OVER', `Final Score: ${state.score.toLocaleString()}`);
  }
  g.restore();
}
