import type { View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState } from '../logic/types';
import { label } from './draw';

const PAD = 16;

/** Score and level on the left, the shop's reputation (three strikes) on the right. */
export function drawHud(g: CanvasRenderingContext2D, view: View, state: GameState): void {
  const y = view.top + 6;
  label(
    g,
    String(state.score),
    { x: PAD, y: y + 14 },
    { font: '800 30px', color: CONFIG.colors.text },
  );
  label(
    g,
    `Level ${state.level}  Served ${state.served}`,
    { x: PAD, y: y + 38 },
    { font: '700 12px', color: CONFIG.colors.muted },
  );
  for (let i = 0; i < state.maxReputation; i += 1) {
    g.fillStyle = i < state.reputation ? CONFIG.colors.gold : 'rgba(255,255,255,0.18)';
    g.beginPath();
    g.arc(view.width - PAD - 8 - i * 22, y + 14, 8, 0, Math.PI * 2);
    g.fill();
  }
}
