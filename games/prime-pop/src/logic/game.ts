import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { applyGravity, initBoard, isOverflowing, pushRow, sumOf } from './board';
import { bestSelection } from './hint';
import { levelOf, rewardsFor } from './progress';
import { calculateScore, isPrime } from './primes';
import type { GameState, PopOutcome, TickOutcome } from './types';

/** Time between rising rows: slow on level 1, a little faster with every level. */
export function spawnIntervalMs(state: Pick<GameState, 'mode' | 'primesPopped'>): number {
  const steps = levelOf(state.primesPopped) - 1;
  if (state.mode === 'timed') {
    return Math.max(
      CONFIG.timedMinSpawnMs,
      CONFIG.timedStartSpawnMs * CONFIG.timedLevelSpeedup ** steps,
    );
  }
  return Math.max(CONFIG.minSpawnMs, CONFIG.startSpawnMs * CONFIG.levelSpeedup ** steps);
}

/** Row `n` always comes from its own fork, so a resumed run deals exactly the same rows. */
const rowRng = (rng: Rng, row: number): Rng => rng.fork(`row-${row}`);

export function createGame(mode: string, seed: string, rng: Rng): GameState {
  const { tiles, nextId } = initBoard(rng.fork('init'));
  const base = { mode, primesPopped: 0 };
  return {
    mode,
    seed,
    tiles,
    selected: [],
    score: 0,
    combo: 0,
    comboMs: 0,
    bestCombo: 0,
    highestPrime: 0,
    primesPopped: 0,
    spawnMs: spawnIntervalMs(base),
    timeLeftMs: CONFIG.timedDurationMs,
    elapsedMs: 0,
    rowsSpawned: 0,
    nextId,
    hints: CONFIG.hintsStart,
    discovered: [],
    assisted: false,
    status: 'playing',
    overReason: null,
  };
}

export const selectedSum = (state: GameState): number => sumOf(state.tiles, state.selected);

export const canPop = (state: GameState): boolean =>
  state.selected.length > 0 && isPrime(selectedSum(state));

/** Select or deselect a tile. Returns the same state when nothing changes. */
export function toggleTile(state: GameState, id: number): GameState {
  if (state.status !== 'playing' || !state.tiles.some((tile) => tile.id === id)) return state;
  if (state.selected.includes(id)) {
    return { ...state, selected: state.selected.filter((item) => item !== id), assisted: false };
  }
  if (state.selected.length >= CONFIG.maxSelection) return state;
  return { ...state, selected: [...state.selected, id] };
}

export function clearSelection(state: GameState): GameState {
  return state.selected.length === 0 ? state : { ...state, selected: [], assisted: false };
}

function earnedHints(state: GameState, primes: number): number {
  const before = Math.floor(state.primesPopped / CONFIG.primesPerHint);
  const after = Math.floor(primes / CONFIG.primesPerHint);
  return Math.min(CONFIG.hintsMax, state.hints + (after - before));
}

function popPrime(state: GameState, sum: number): PopOutcome {
  const removed = state.tiles.filter((tile) => state.selected.includes(tile.id));
  const tiles = applyGravity(state.tiles.filter((tile) => !state.selected.includes(tile.id)));
  const combo = state.comboMs > 0 ? state.combo + 1 : 1;
  const earned = calculateScore(sum, removed.length, combo);
  const points = state.assisted ? Math.round(earned * CONFIG.assistedScoreShare) : earned;
  const big = removed.length >= CONFIG.reliefMinTiles || sum >= CONFIG.reliefMinPrime;
  const primes = state.primesPopped + 1;
  const rewards = rewardsFor(state, { sum, combo, tilesLeft: tiles.length });
  const breather = (big ? CONFIG.reliefMs : 0) + rewards.reliefMs;
  const spawnMs = state.spawnMs + breather;
  const next: GameState = {
    ...state,
    tiles,
    selected: [],
    assisted: false,
    score: state.score + points + rewards.bonus,
    combo,
    comboMs: CONFIG.comboWindowMs,
    bestCombo: Math.max(state.bestCombo, combo),
    highestPrime: Math.max(state.highestPrime, sum),
    primesPopped: primes,
    spawnMs: tiles.length === 0 ? Math.min(spawnMs, CONFIG.clearRespawnMs) : spawnMs,
    hints: Math.min(CONFIG.hintsMax, earnedHints(state, primes) + rewards.hints),
    discovered: rewards.discovered,
  };
  return {
    state: next,
    kind: 'prime',
    sum,
    points,
    bonus: rewards.bonus,
    events: rewards.events,
    removed,
  };
}

/** Pop the selected tiles. A prime sum scores; any other sum breaks the combo and costs time. */
export function popSelection(state: GameState): PopOutcome {
  const sum = selectedSum(state);
  if (state.status !== 'playing' || state.selected.length === 0) {
    return { state, kind: 'empty', sum: 0, points: 0, bonus: 0, events: [], removed: [] };
  }
  if (isPrime(sum)) return popPrime(state, sum);
  const next: GameState = {
    ...state,
    selected: [],
    assisted: false,
    combo: 0,
    comboMs: 0,
    spawnMs: state.spawnMs - CONFIG.invalidPenaltyMs,
  };
  return { state: next, kind: 'invalid', sum, points: 0, bonus: 0, events: [], removed: [] };
}

/** Spend a hint: select the best-scoring prime group. Its pop scores less. */
export function useHint(state: GameState): GameState {
  if (state.status !== 'playing' || state.hints <= 0) return state;
  const suggestion = bestSelection(state.tiles);
  if (!suggestion) return state;
  return { ...state, selected: suggestion.ids, hints: state.hints - 1, assisted: true };
}

function pushNextRow(state: GameState, rng: Rng): GameState {
  if (isOverflowing(state.tiles)) return { ...state, status: 'over', overReason: 'overflow' };
  const pushed = pushRow(state.tiles, state.nextId, rowRng(rng, state.rowsSpawned));
  return {
    ...state,
    tiles: pushed.tiles,
    nextId: pushed.nextId,
    rowsSpawned: state.rowsSpawned + 1,
    spawnMs: spawnIntervalMs(state),
  };
}

/** Advance the clock: combo window, Blitz timer, and the rising rows. */
export function tick(state: GameState, dtMs: number, rng: Rng): TickOutcome {
  if (state.status !== 'playing') return { state, rowPushed: false };
  let next: GameState = {
    ...state,
    elapsedMs: state.elapsedMs + dtMs,
    comboMs: Math.max(0, state.comboMs - dtMs),
    spawnMs: state.spawnMs - dtMs,
  };
  if (next.comboMs === 0) next = { ...next, combo: 0 };
  if (next.mode === 'timed') {
    next = { ...next, timeLeftMs: Math.max(0, next.timeLeftMs - dtMs) };
    if (next.timeLeftMs === 0)
      return { state: { ...next, status: 'over', overReason: 'time' }, rowPushed: false };
  }
  if (next.spawnMs > 0) return { state: next, rowPushed: false };
  const pushed = pushNextRow(next, rng);
  return { state: pushed, rowPushed: pushed.status === 'playing' };
}
