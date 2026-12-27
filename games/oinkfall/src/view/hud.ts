import { drawText, roundRect, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState } from '../logic/types';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';
const PAD = 16;
const BAR_H = 8;

function drawLives(g: Ctx, view: View, state: GameState, y: number): void {
  const { lives, maxLives } = state;
  for (let i = 0; i < maxLives; i += 1) {
    const x = view.width - PAD - 8 - i * 22;
    g.fillStyle = i < lives ? CONFIG.colors.pig : 'rgba(255, 255, 255, 0.18)';
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = i < lives ? CONFIG.colors.pigDark : 'rgba(255, 255, 255, 0.12)';
    g.beginPath();
    g.ellipse(x + 2.5, y + 1.5, 3.4, 2.8, 0, 0, Math.PI * 2);
    g.fill();
  }
}

function drawGoal(g: Ctx, view: View, state: GameState, y: number): void {
  const w = view.width - PAD * 2;
  g.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundRect(g, { x: PAD, y, w, h: BAR_H }, BAR_H / 2);
  g.fill();
  const part = Math.min(1, state.savings / state.goal);
  if (part <= 0) return;
  g.fillStyle = CONFIG.colors.gold;
  roundRect(g, { x: PAD, y, w: Math.max(BAR_H, w * part), h: BAR_H }, BAR_H / 2);
  g.fill();
}

/** Score and combo on the left, the bank's level goal as a bar, and the cracks left on the right. */
export function drawHud(g: Ctx, view: View, state: GameState): void {
  const y = view.top + 6;
  drawText(
    g,
    state.score.toLocaleString(),
    { x: PAD, y: y + 10 },
    { font: `800 30px ${FONT}`, color: CONFIG.colors.text, align: 'left' },
  );
  if (state.combo > 1) {
    drawText(
      g,
      `x${state.combo}`,
      { x: PAD + 110, y: y + 12 },
      { font: `800 18px ${FONT}`, color: CONFIG.colors.good, align: 'left' },
    );
  }
  drawLives(g, view, state, y + 14);
  drawGoal(g, view, state, y + 36);
  drawText(
    g,
    `Level ${state.level}`,
    { x: PAD, y: y + 60 },
    { font: `700 13px ${FONT}`, color: CONFIG.colors.muted, align: 'left' },
  );
}
