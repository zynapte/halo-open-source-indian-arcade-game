import type { Rect } from '@halo/game-utils';
import { CONFIG } from '../config';
import type { Outcome } from '../logic/types';
import { label, panel } from './kit';

const C = CONFIG.colors;

/** What the decision led to, laid over the file for a moment. */
export function drawResult(g: CanvasRenderingContext2D, card: Rect, outcome: Outcome): void {
  g.fillStyle = 'rgba(12, 16, 64, 0.88)';
  panel(g, card, 'rgba(12, 16, 64, 0.9)');
  const cx = card.x + card.w / 2;
  const mid = card.y + card.h / 2;
  const head = outcome.timeout
    ? 'Too slow: rejected'
    : !outcome.approved
      ? 'Rejected'
      : outcome.defaulted
        ? 'Defaulted'
        : 'Repaid with interest';
  const color = outcome.defaulted ? C.bad : outcome.approved ? C.good : C.muted;
  label(g, head, { x: cx, y: mid - 40 }, { font: '800 26px', color, align: 'center' });
  if (outcome.delta !== 0) {
    const sign = outcome.delta > 0 ? '+' : '';
    label(
      g,
      `${sign}${Math.round(outcome.delta)}k`,
      { x: cx, y: mid },
      { font: '800 34px', color, align: 'center' },
    );
  }
  label(
    g,
    outcome.good ? 'Good call' : 'Against the odds',
    { x: cx, y: mid + 44 },
    { font: '700 16px', color: outcome.good ? C.good : C.gold, align: 'center' },
  );
}
