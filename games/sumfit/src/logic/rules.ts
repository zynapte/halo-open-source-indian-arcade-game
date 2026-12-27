import { CONFIG } from '../config';
import {
  filledValues,
  firstEmpty,
  inTray,
  isCorrect,
  withPuzzle,
  type GameEvent,
  type GameState,
  type Step,
} from './game';

const noop = (state: GameState): Step => ({ state, events: [] });

function solvedStep(s: GameState): Step {
  const speed = Math.max(
    0,
    CONFIG.speedMax - Math.floor(s.puzzleMs / 1000) * CONFIG.speedPerSecond,
  );
  const mult = Math.min(CONFIG.streakCap, 1 + CONFIG.streakStep * s.streak);
  const raw = (CONFIG.basePoints + CONFIG.perLevelPoints * s.level + speed) * mult;
  const points = Math.round(raw * (s.assisted ? CONFIG.assistedShare : 1));
  const streak = s.streak + 1;
  const state: GameState = {
    ...s,
    score: s.score + points,
    streak,
    bestStreak: Math.max(s.bestStreak, streak),
    solved: s.solved + 1,
    timeLeftMs: s.timeLeftMs === null ? null : s.timeLeftMs + CONFIG.blitzSolveMs,
    phase: 'solved',
  };
  return { state, events: [{ type: 'solved', points, streak }] };
}

function wrongStep(s: GameState): Step {
  const strikes = s.mode === 'classic' ? s.strikes + 1 : s.strikes;
  const state: GameState = {
    ...s,
    strikes,
    streak: 0,
    fills: s.fills.map(() => null),
    score: s.mode === 'daily' ? Math.max(0, s.score - CONFIG.dailyWrongPenalty) : s.score,
    timeLeftMs: s.timeLeftMs === null ? null : s.timeLeftMs - CONFIG.blitzWrongMs,
  };
  const events: GameEvent[] = [{ type: 'wrong' }];
  if (strikes >= s.strikeLimit) return finish(state, 'strikes', events);
  if (state.timeLeftMs !== null && state.timeLeftMs <= 0) return finish(state, 'time', events);
  return { state, events };
}

function finish(s: GameState, reason: 'strikes' | 'time' | 'done', events: GameEvent[]): Step {
  const state: GameState = { ...s, phase: 'over', overReason: reason };
  return { state, events: [...events, { type: 'over', reason }] };
}

/** Put a tile from the tray into a blank (the first empty one unless `blank` is given). Checks the answer when full. */
export function place(s: GameState, tileId: number, blank?: number): Step {
  const target = blank ?? firstEmpty(s);
  if (
    s.phase !== 'playing' ||
    target < 0 ||
    s.fills[target] !== null ||
    !s.tiles.some((t) => t.id === tileId) ||
    !inTray(s, tileId)
  ) {
    return noop(s);
  }
  const fills = s.fills.map((f, i) => (i === target ? tileId : f));
  const next: GameState = { ...s, fills };
  const events: GameEvent[] = [{ type: 'place' }];
  if (filledValues(next) === null) return { state: next, events };
  const out = isCorrect(next) ? solvedStep(next) : wrongStep(next);
  return { state: out.state, events: [...events, ...out.events] };
}

/** Take the tile out of a blank and back to the tray. */
export function remove(s: GameState, blank: number): Step {
  if (s.phase !== 'playing' || s.fills[blank] === null || s.fills[blank] === undefined)
    return noop(s);
  return {
    state: { ...s, fills: s.fills.map((f, i) => (i === blank ? null : f)) },
    events: [{ type: 'remove' }],
  };
}

/** Fix the first blank that is empty or wrong with the right tile (the solve then scores half). */
export function useHint(s: GameState): Step {
  if (s.phase !== 'playing' || s.hints <= 0) return noop(s);
  const wanted = s.puzzle.solution;
  const blank = s.fills.findIndex((id, i) => s.tiles.find((t) => t.id === id)?.value !== wanted[i]);
  if (blank < 0) return noop(s);
  const cleared = s.fills.map((f, i) => (i === blank ? null : f));
  const tile = s.tiles.find((t) => t.value === wanted[blank] && !cleared.includes(t.id));
  if (!tile) return noop(s);
  const placed = cleared.map((f, i) => (i === blank ? tile.id : f));
  const next: GameState = { ...s, fills: placed, hints: s.hints - 1, assisted: true };
  const out =
    filledValues(next) !== null && isCorrect(next) ? solvedStep(next) : { state: next, events: [] };
  return { state: out.state, events: [{ type: 'hint' }, ...out.events] };
}

/** Time passes: the puzzle clock, and in Blitz the countdown. */
export function tick(s: GameState, dtMs: number): Step {
  if (s.phase !== 'playing') return noop(s);
  const next: GameState = {
    ...s,
    puzzleMs: s.puzzleMs + dtMs,
    timeLeftMs: s.timeLeftMs === null ? null : Math.max(0, s.timeLeftMs - dtMs),
  };
  if (next.timeLeftMs === 0) return finish(next, 'time', []);
  return { state: next, events: [] };
}

/** After a solve: the next puzzle, or the end of the Daily set. */
export function advance(s: GameState): Step {
  if (s.phase !== 'solved') return noop(s);
  if (s.mode === 'daily' && s.level >= CONFIG.dailyPuzzles) return finish(s, 'done', []);
  return { state: withPuzzle(s, s.level + 1), events: [] };
}
