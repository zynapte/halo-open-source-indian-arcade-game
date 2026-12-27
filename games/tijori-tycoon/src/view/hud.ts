import type { Rect, View } from '@halo/game-utils';
import { CONFIG } from '../config';
import { decideTime } from '../logic/game';
import type { GameState } from '../logic/types';
import { label, panel } from './kit';

const PAD = 16;
const C = CONFIG.colors;

/** The vault and the score on the left, the round and the streak on the right, and the decision timer. */
export function drawHud(
  g: CanvasRenderingContext2D,
  view: View,
  state: GameState,
  timer: Rect,
): void {
  const y = view.top + 6;
  label(
    g,
    `${Math.round(state.capital).toLocaleString()}k`,
    { x: PAD, y: y + 14 },
    { font: '800 28px', color: state.capital < CONFIG.capital * 0.4 ? C.bad : C.text },
  );
  label(g, `Score ${state.score}`, { x: PAD, y: y + 38 }, { font: '700 12px', color: C.muted });
  label(
    g,
    `${state.round} / ${CONFIG.rounds}`,
    { x: view.width - PAD, y: y + 14 },
    { font: '800 22px', color: C.text, align: 'right' },
  );
  const streak = state.streak > 1 ? `Streak ${state.streak}` : 'Vault';
  label(
    g,
    streak,
    { x: view.width - PAD, y: y + 38 },
    { font: '700 12px', color: state.streak > 1 ? C.good : C.muted, align: 'right' },
  );
  panel(g, timer, 'rgba(255,255,255,0.14)', 4);
  if (state.phase !== 'decide') return;
  const part = Math.max(0, state.timeLeft / decideTime(state.round));
  panel(g, { ...timer, w: Math.max(8, timer.w * part) }, part > 0.3 ? C.gold : C.bad, 4);
}
