import { CONFIG } from '../config';
import { resolveTap } from './chain';
import type { Board, Pos } from './types';

export interface Plan {
  points: number;
  taps: Pos[];
}

/** Candidate first taps, best immediate score first, trimmed to the branching limit. */
function candidates(
  board: Board,
  target: number,
  tapsLeft: number,
): { pos: Pos; board: Board; points: number }[] {
  const options = board.entries().flatMap(({ x, y }) => {
    const result = resolveTap(board, { x, y }, target);
    return result ? [{ pos: { x, y }, board: result.board, points: result.points }] : [];
  });
  options.sort((a, b) => b.points - a.points);
  return options.slice(0, CONFIG.solverBranching[tapsLeft] ?? options.length);
}

/**
 * Best total score over the remaining taps. Explores the strongest few taps at each depth
 * (see `CONFIG.solverBranching`), so it is a very good plan rather than a proven optimum.
 */
export function bestPlan(board: Board, target: number, tapsLeft: number): Plan {
  if (tapsLeft === 0) return { points: 0, taps: [] };
  let best: Plan = { points: 0, taps: [] };
  for (const option of candidates(board, target, tapsLeft)) {
    const rest = bestPlan(option.board, target, tapsLeft - 1);
    const total = option.points + rest.points;
    if (total > best.points) best = { points: total, taps: [option.pos, ...rest.taps] };
  }
  return best;
}
