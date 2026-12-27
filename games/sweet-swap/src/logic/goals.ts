import { CONFIG } from '../config';
import type { Board, Goal, GameState } from './types';

/** Fraction 0..1 of a goal that is done. */
export function goalProgress(goal: Goal, levelScore: number): number {
  const got = goal.type === 'score' ? levelScore : goal.got;
  return Math.min(1, got / goal.target);
}

export const goalDone = (goal: Goal, levelScore: number): boolean =>
  goalProgress(goal, levelScore) >= 1;

/** True in the journey when every goal of the current level is met. */
export function levelWon(state: GameState): boolean {
  return state.level > 0 && state.goals.every((g) => goalDone(g, state.levelScore));
}

/** Credit a clear: points, collected sweets and cleared jelly. `board` is the board before the clear. */
export function creditClear(
  state: GameState,
  board: Board,
  clear: { cells: number[]; points: number; cascade: number },
): GameState {
  const kindCount = new Map<number, number>();
  let jellyCleared = 0;
  const jelly = [...state.jelly];
  for (const i of clear.cells) {
    const kind = board[i]?.kind ?? -1;
    if (kind >= 0) kindCount.set(kind, (kindCount.get(kind) ?? 0) + 1);
    if (jelly[i]) {
      jelly[i] = false;
      jellyCleared += 1;
    }
  }
  const goals = state.goals.map((g): Goal => {
    if (g.type === 'collect') return { ...g, got: g.got + (kindCount.get(g.kind) ?? 0) };
    if (g.type === 'jelly') return { ...g, got: g.got + jellyCleared };
    return g;
  });
  return {
    ...state,
    goals,
    jelly,
    score: state.score + clear.points,
    levelScore: state.levelScore + clear.points,
    cleared: state.cleared + clear.cells.length,
    bestCascade: Math.max(state.bestCascade, clear.cascade),
  };
}

/** Points for finishing a level: every move left is worth something, plus a flat reward. */
export const levelBonus = (state: GameState): number =>
  (state.movesLeft ?? 0) * CONFIG.leftoverMovePoints + state.level * CONFIG.levelClearPoints;
