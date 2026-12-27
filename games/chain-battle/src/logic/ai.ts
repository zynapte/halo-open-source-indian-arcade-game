import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { capacityOf, neighbours, tally } from './board';
import { canPlace, play, sizeOf, type GameState, type Level } from './game';

export const legalMoves = (state: GameState): number[] =>
  state.cells.flatMap((_, i) => (canPlace(state, i) ? [i] : []));

/** True when an enemy cell next to `index` is one orb from exploding into it. */
function threatened(state: GameState, index: number, me: number): boolean {
  const size = sizeOf(state);
  return neighbours(size, index).some((n) => {
    const c = state.cells[n];
    return !!c && c.owner !== -1 && c.owner !== me && c.count === capacityOf(size, n) - 1;
  });
}

function exposure(state: GameState, me: number): number {
  let risk = 0;
  state.cells.forEach((c, i) => {
    if (c.owner === me && threatened(state, i, me)) risk += c.count + 1;
  });
  return risk;
}

/** Higher is better for `me`: material, spread, and not leaving cells open to capture. */
export function evaluate(state: GameState, me: number): number {
  if (state.winner !== null) return state.winner === me ? 100000 : -100000;
  if (state.eliminated[me]) return -100000;
  const mine = tally(state.cells, me);
  let enemyOrbs = 0;
  let enemyCells = 0;
  state.kinds.forEach((_, seat) => {
    if (seat === me || state.eliminated[seat]) return;
    const t = tally(state.cells, seat);
    enemyOrbs += t.orbs;
    enemyCells += t.cells;
  });
  return mine.orbs * 2 + mine.cells * 3 - enemyOrbs * 2 - enemyCells * 3 - exposure(state, me) * 4;
}

function scored(state: GameState, moves: number[], me: number): { index: number; score: number }[] {
  return moves.flatMap((index) => {
    const out = play(state, index);
    return out ? [{ index, score: evaluate(out.state, me) }] : [];
  });
}

/** Two plies: my move, then the opponent's best reply to it. */
function lookAhead(state: GameState, me: number, rng: Rng): number {
  const first = scored(state, legalMoves(state), me).sort((a, b) => b.score - a.score);
  const top = first.slice(0, CONFIG.hardCandidates);
  let best = top[0]?.index ?? -1;
  let bestScore = -Infinity;
  for (const cand of top) {
    const after = play(state, cand.index)?.state;
    if (!after) continue;
    const worst = after.winner !== null ? cand.score : replyValue(after, me, cand.score);
    const tie = rng.next() * 0.01;
    if (worst + tie > bestScore) {
      bestScore = worst + tie;
      best = cand.index;
    }
  }
  return best;
}

function replyValue(after: GameState, me: number, fallback: number): number {
  const replies = scored(after, legalMoves(after), me);
  return replies.length === 0 ? fallback : Math.min(...replies.map((r) => r.score));
}

function easyMove(state: GameState, me: number, rng: Rng): number {
  const moves = legalMoves(state);
  const safe = moves.filter((i) => !threatened(state, i, me));
  const pool = safe.length > 0 ? safe : moves;
  if (rng.next() < 0.3) return greedy(state, me, rng);
  return pool[rng.int(0, pool.length - 1)] ?? -1;
}

function greedy(state: GameState, me: number, rng: Rng): number {
  const ranked = scored(state, legalMoves(state), me).map((m) => ({
    ...m,
    score: m.score + rng.next(),
  }));
  ranked.sort((a, b) => b.score - a.score);
  return ranked[0]?.index ?? -1;
}

/** Pick a cell for the AI whose turn it is; -1 when there is nothing to play. */
export function chooseMove(state: GameState, level: Level, rng: Rng): number {
  const me = state.turn;
  const own = rng.fork(`ai-${state.turns}`);
  if (level === 'easy') return easyMove(state, me, own);
  if (level === 'hard') return lookAhead(state, me, own);
  return greedy(state, me, own);
}
