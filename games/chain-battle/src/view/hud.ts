import { drawText, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import { tally } from '../logic/board';
import { isPass, type GameState } from '../logic/game';
import { drawOrb } from './board-view';

type Ctx = CanvasRenderingContext2D;

export const colorOf = (seat: number): string => CONFIG.playerColors[seat] ?? CONFIG.colors.text;

export function nameOf(state: GameState, seat: number): string {
  if (isPass(state)) return `Player ${seat + 1}`;
  return state.kinds[seat] === 'ai' ? 'AI' : 'You';
}

/** One chip per player: colour, name and orbs left. The player to move glows. */
export function drawPlayers(ctx: Ctx, view: View, state: GameState): void {
  const count = state.kinds.length;
  const slot = (view.width - 24) / count;
  const y = view.top + 22;
  state.kinds.forEach((_, seat) => {
    const x = 12 + slot * (seat + 0.5);
    const out = state.eliminated[seat];
    const active = seat === state.turn && state.winner === null;
    ctx.save();
    ctx.globalAlpha = out ? 0.3 : 1;
    drawOrb(ctx, { x: x - slot * 0.28, y }, active ? 11 : 8, colorOf(seat));
    ctx.restore();
    const label = out ? 'OUT' : String(tally(state.cells, seat).orbs);
    drawText(
      ctx,
      label,
      { x: x + slot * 0.05, y },
      {
        font: `${active ? 800 : 600} 15px "Space Grotesk", system-ui, sans-serif`,
        color: active ? CONFIG.colors.text : CONFIG.colors.muted,
      },
    );
  });
}

export function hintFor(state: GameState): string {
  if (state.winner !== null) {
    const who = nameOf(state, state.winner);
    return state.kinds.length === 2 && !isPass(state) && state.winner === 0
      ? 'You win!'
      : `${who} wins!`;
  }
  if (state.kinds[state.turn] === 'ai') return 'AI is thinking';
  if (isPass(state)) return `${nameOf(state, state.turn)}: tap an empty or your own cell`;
  return 'Tap an empty or your own cell';
}

export function drawFooter(ctx: Ctx, view: View, state: GameState): void {
  drawText(
    ctx,
    hintFor(state),
    { x: view.width / 2, y: view.bottom - 22 },
    {
      font: '600 14px Inter, system-ui, sans-serif',
      color: state.winner === null ? colorOf(state.turn) : CONFIG.colors.text,
    },
  );
}
