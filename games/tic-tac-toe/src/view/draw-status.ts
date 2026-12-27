import { drawText, roundRect, type Point } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState } from '../logic/types';
import type { BoardLayout } from './layout';

export function drawStatus(
  g: CanvasRenderingContext2D,
  layout: BoardLayout,
  state: GameState,
  animTime: number,
): void {
  const { statusRect } = layout;
  const centerY = statusRect.y + statusRect.h / 2;
  const centerX = statusRect.x + statusRect.w / 2;

  roundRect(g, statusRect, 22);

  if (state.status === 'playing') {
    drawTurnBanner(g, layout, state, animTime);
  } else if (state.status === 'round-won') {
    drawWonBanner(g, centerX, centerY, state);
  } else if (state.status === 'round-draw') {
    drawDrawBanner(g, centerX, centerY);
  } else if (state.status === 'game-over') {
    drawGameOverBanner(g, centerX, centerY);
  }
}

function drawTurnBanner(
  g: CanvasRenderingContext2D,
  layout: BoardLayout,
  state: GameState,
  animTime: number,
): void {
  const { statusRect } = layout;
  const cx = statusRect.x + statusRect.w / 2;
  const cy = statusRect.y + statusRect.h / 2;

  const isX = state.turn === 'X';
  const color = isX ? CONFIG.colors.xColor : CONFIG.colors.oColor;
  const glow = isX ? CONFIG.colors.xGlow : CONFIG.colors.oGlow;

  g.fillStyle = 'rgba(23, 31, 51, 0.85)';
  g.fill();
  g.strokeStyle = glow;
  g.lineWidth = 1.5;
  g.stroke();

  let text = '';
  if (state.mode === 'pass2') {
    text = isX ? "PLAYER X'S TURN" : "PLAYER O'S TURN";
  } else if (isX) {
    text = 'YOUR TURN (X)';
  } else {
    const dots = '.'.repeat(1 + (Math.floor(animTime / 350) % 3));
    text = `CPU THINKING${dots}`;
  }

  drawTurnDot(g, { x: cx - (text.length * 4.5 + 14), y: cy }, color, glow);
  drawText(
    g,
    text,
    { x: cx + 6, y: cy },
    { font: '700 13px "Space Grotesk", sans-serif', color, align: 'center' },
  );
}

function drawTurnDot(g: CanvasRenderingContext2D, at: Point, color: string, glow: string): void {
  g.save();
  g.shadowColor = glow;
  g.shadowBlur = 8;
  g.fillStyle = color;
  g.beginPath();
  g.arc(at.x, at.y, 5, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawWonBanner(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  state: GameState,
): void {
  const isX = state.winner === 'X';
  const color = isX ? CONFIG.colors.xColor : CONFIG.colors.oColor;
  g.fillStyle = isX ? 'rgba(0, 240, 255, 0.15)' : 'rgba(255, 42, 133, 0.15)';
  g.fill();
  g.strokeStyle = color;
  g.lineWidth = 2;
  g.stroke();

  const text =
    state.mode === 'pass2'
      ? isX
        ? '🎉 PLAYER X WINS THE ROUND!'
        : '🎉 PLAYER O WINS THE ROUND!'
      : isX
        ? '🎉 YOU WIN!'
        : 'CPU WINS THIS ROUND!';

  drawText(
    g,
    text,
    { x: cx, y: cy },
    { font: '700 14px "Space Grotesk", sans-serif', color: '#FFFFFF', align: 'center' },
  );
}

function drawDrawBanner(g: CanvasRenderingContext2D, cx: number, cy: number): void {
  g.fillStyle = 'rgba(255, 184, 0, 0.12)';
  g.fill();
  g.strokeStyle = CONFIG.colors.gold;
  g.lineWidth = 1.5;
  g.stroke();

  drawText(
    g,
    "IT'S A DRAW!",
    { x: cx, y: cy },
    { font: '700 14px "Space Grotesk", sans-serif', color: CONFIG.colors.gold, align: 'center' },
  );
}

function drawGameOverBanner(g: CanvasRenderingContext2D, cx: number, cy: number): void {
  g.fillStyle = 'rgba(239, 68, 68, 0.2)';
  g.fill();
  g.strokeStyle = CONFIG.colors.red;
  g.lineWidth = 2;
  g.stroke();

  drawText(
    g,
    'GAME OVER',
    { x: cx, y: cy },
    { font: '700 14px "Space Grotesk", sans-serif', color: '#FF6B6B', align: 'center' },
  );
}
