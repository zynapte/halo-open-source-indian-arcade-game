import { drawText, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { GameState } from '../logic/game';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Space Grotesk", system-ui, sans-serif';

/** Score big at the top left; coin count under it. */
export function drawHud(g: Ctx, view: View, state: GameState): void {
  const y = view.top + 6;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.45)';
  g.shadowBlur = 6;
  drawText(
    g,
    state.score.toLocaleString(),
    { x: 16, y: y + 10 },
    { font: `800 30px ${FONT}`, color: CONFIG.colors.text, align: 'left' },
  );
  g.restore();
  g.fillStyle = CONFIG.colors.coin;
  g.beginPath();
  g.arc(24, y + 42, 7, 0, Math.PI * 2);
  g.fill();
  drawText(
    g,
    String(state.coinsTaken),
    { x: 38, y: y + 43 },
    { font: `700 15px ${FONT}`, color: CONFIG.colors.text, align: 'left' },
  );
}
