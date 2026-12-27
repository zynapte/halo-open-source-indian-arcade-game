import type { View } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Attempt, GameState } from '../logic/game';

type Ctx = CanvasRenderingContext2D;

const OUTCOME_TITLES: Record<Attempt['outcome'], { title: string; color: string }> = {
  hit: { title: 'GREAT HIT!', color: CONFIG.colors.good },
  caught: { title: 'CAUGHT OUT!', color: CONFIG.colors.bad },
  'missed-tip': { title: 'MISSED TIP', color: CONFIG.colors.bad },
  'missed-swing': { title: 'MISSED SWING', color: CONFIG.colors.bad },
};

function drawCardDetails(ctx: Ctx, cardY: number, view: View, state: GameState): void {
  const last = state.attempts[state.attempts.length - 1];
  if (!last) return;

  if (last.outcome === 'hit') {
    ctx.font = '700 16px "Space Grotesk", monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      `${last.distance.toFixed(1)}m  =  +${last.lengths} Danda`,
      view.width / 2,
      cardY + 58,
    );

    if (last.perfect) {
      ctx.font = '700 12px "Space Grotesk", system-ui, sans-serif';
      ctx.fillStyle = CONFIG.colors.gold;
      ctx.fillText('★ PERFECT HIT (+25% BONUS) ★', view.width / 2, cardY + 80);
    }
  } else {
    ctx.font = '500 14px "Space Grotesk", system-ui, sans-serif';
    ctx.fillStyle = CONFIG.colors.muted;
    ctx.fillText(`Score: ${state.score} Danda`, view.width / 2, cardY + 62);
  }
}

export function drawResultCard(ctx: Ctx, view: View, state: GameState): void {
  const last = state.attempts[state.attempts.length - 1];
  if (!last || state.phase !== 'result') return;

  const cardW = Math.min(340, view.width - 32);
  const cardH = 120;
  const cardX = (view.width - cardW) / 2;
  const cardY = view.bottom - 150;
  const spec = OUTCOME_TITLES[last.outcome];

  ctx.save();
  ctx.fillStyle = 'rgba(22, 18, 14, 0.9)';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();

  ctx.strokeStyle = spec.color;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.font = '800 20px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = spec.color;
  ctx.fillText(spec.title, view.width / 2, cardY + 30);

  drawCardDetails(ctx, cardY, view, state);

  ctx.font = '600 12px "Space Grotesk", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillText('TAP TO CONTINUE', view.width / 2, cardY + 104);
  ctx.restore();
}
