import { drawButton, roundRect } from '@halo/game-utils';
import type { GameState } from '../logic/types';
import type { BoardLayout } from './layout';

export function drawFooter(
  g: CanvasRenderingContext2D,
  layout: BoardLayout,
  state: GameState,
  animTime: number,
): void {
  const { actionBtnRect } = layout;

  if (state.status === 'round-won' || state.status === 'round-draw') {
    const pulse = 0.94 + 0.06 * Math.sin(animTime / 180);
    drawButton(g, actionBtnRect, 'NEXT ROUND →', {
      fill: '#00F0FF',
      stroke: '#FFFFFF',
      text: '#0A0D16',
      font: '700 15px "Space Grotesk", sans-serif',
      radius: 14,
    });

    g.save();
    roundRect(g, actionBtnRect, 14);
    g.strokeStyle = `rgba(255, 255, 255, ${pulse * 0.4})`;
    g.lineWidth = 3;
    g.stroke();
    g.restore();
  } else if (state.status === 'game-over') {
    drawButton(g, actionBtnRect, 'PLAY AGAIN', {
      fill: '#FF2A85',
      stroke: '#FFFFFF',
      text: '#FFFFFF',
      font: '700 15px "Space Grotesk", sans-serif',
      radius: 14,
    });
  } else if (state.mode === 'pass2') {
    drawButton(g, actionBtnRect, 'RESET MATCH', {
      fill: 'rgba(255, 255, 255, 0.08)',
      stroke: 'rgba(255, 255, 255, 0.2)',
      text: '#8E99B7',
      font: '600 13px Inter, sans-serif',
      radius: 14,
    });
  }
}
