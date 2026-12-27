import { drawText, type Rect, type View } from '@halo/game-utils';
import { CONFIG } from '../config';
import { isParty, target, type GameState } from '../logic/game';

type Ctx = CanvasRenderingContext2D;

const SIDE = 16;

export const colorOf = (seat: number): string => CONFIG.playerColors[seat] ?? CONFIG.colors.text;

export function nameOf(state: GameState, seat: number): string {
  if (isParty(state)) return `Player ${seat + 1}`;
  return state.kinds[seat] === 'cpu' ? 'CPU' : 'You';
}

/** One label per player across the top; whoever's turn it is stands out. */
export function drawHeader(ctx: Ctx, view: View, state: GameState): void {
  const y = view.top + 18;
  const count = state.kinds.length;
  const slot = (view.width - SIDE * 2) / count;
  state.kinds.forEach((_, seat) => {
    const active = seat === state.turn && state.phase !== 'over';
    const short = isParty(state) ? `P${seat + 1}` : nameOf(state, seat);
    drawText(
      ctx,
      `${short}  ${state.pos[seat] || '-'}`,
      { x: SIDE + slot * (seat + 0.5), y },
      {
        font: `${active ? 800 : 600} 15px "Space Grotesk", system-ui, sans-serif`,
        color: active ? colorOf(seat) : CONFIG.colors.muted,
      },
    );
  });
}

/** The seat whose reroll stock the HUD shows: the person to move, or the first player while the CPU plays. */
export const shownSeat = (state: GameState): number =>
  state.kinds[state.turn] === 'cpu' ? 0 : state.turn;

export function drawInfo(ctx: Ctx, rect: Rect, state: GameState, hint: string): void {
  const x = rect.x;
  const mid = rect.y + rect.h / 2;
  drawText(
    ctx,
    hint,
    { x, y: mid },
    {
      font: '700 16px "Space Grotesk", system-ui, sans-serif',
      color: CONFIG.colors.text,
      align: 'left',
    },
  );
}

function rolledHint(s: GameState): string {
  const t = target(s, s.turn, s.lastRoll);
  const tail =
    t.via === 'snake'
      ? `snake! down to ${t.final}`
      : t.via === 'ladder'
        ? `ladder! up to ${t.final}`
        : `to ${t.landed}`;
  return `${isParty(s) ? `P${s.turn + 1} ` : ''}Rolled ${s.lastRoll}: ${tail}`;
}

function overHint(s: GameState): string {
  const who = s.winner ?? 0;
  if (isParty(s)) return `Player ${who + 1} wins!`;
  return who === 0 ? 'You reached 100!' : 'CPU reached 100';
}

/** What the player should know right now: the roll and where it leads, whose turn it is, or the result. */
export function hintFor(s: GameState): string {
  if (s.phase === 'rolled') return rolledHint(s);
  if (s.phase === 'over') return overHint(s);
  if (s.kinds[s.turn] === 'cpu') return 'CPU is playing';
  return isParty(s) ? `${nameOf(s, s.turn)}: roll the dice` : 'Roll the dice';
}
