import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';

export type CardFace = 'down' | 'up' | 'matched';
export type Phase = 'preview' | 'playing' | 'cleared' | 'over';

export interface Card {
  symbol: number;
  face: CardFace;
}

export interface GameState {
  mode: string;
  seed: string;
  level: number;
  cards: Card[];
  /** Cards turned up and not yet resolved (0, 1 or 2). */
  open: number[];
  /** True between a mismatch and `settle`: input is locked while the cards are shown. */
  pending: boolean;
  moves: number;
  misses: number;
  maxMisses: number | null;
  /** Misses allowed beyond one per pair in Classic: the lives mode scales it (see `livesFor`). */
  extraMisses: number;
  streak: number;
  bestStreak: number;
  score: number;
  timeLeftMs: number | null;
  previewLeftMs: number;
  phase: Phase;
}

export type GameEvent =
  | { type: 'flip'; index: number }
  | { type: 'match'; cells: [number, number]; points: number; streak: number }
  | { type: 'mismatch'; cells: [number, number] }
  | { type: 'cleared'; bonus: number }
  | { type: 'over'; reason: 'misses' | 'time' };

export const pairsFor = (mode: string, level: number): number => {
  if (mode === 'daily') return CONFIG.dailyPairs;
  const list = CONFIG.pairsByLevel;
  return list[Math.min(level - 1, list.length - 1)] ?? 4;
};

export const previewFor = (level: number): number =>
  Math.max(CONFIG.previewMinMs, CONFIG.previewBaseMs - (level - 1) * CONFIG.previewPerLevelMs);

/** Deal a level: pick `pairs` distinct symbols, double them and shuffle. Deterministic per seed and level. */
export function deal(rng: Rng, pairs: number): Card[] {
  const symbols = rng.shuffle(Array.from({ length: CONFIG.symbols }, (_, i) => i)).slice(0, pairs);
  return rng.shuffle([...symbols, ...symbols]).map((symbol) => ({ symbol, face: 'up' as const }));
}

function levelState(base: GameState, level: number, rng: Rng): GameState {
  const pairs = pairsFor(base.mode, level);
  return {
    ...base,
    level,
    cards: deal(rng.fork(`level-${level}`), pairs),
    open: [],
    pending: false,
    misses: 0,
    maxMisses: base.mode === 'classic' ? pairs + base.extraMisses : null,
    previewLeftMs: previewFor(level),
    phase: 'preview',
  };
}

export function createGame(
  mode: string,
  seed: string,
  rng: Rng,
  extraMisses: number = CONFIG.extraMisses,
): GameState {
  const base: GameState = {
    mode,
    seed,
    level: 1,
    cards: [],
    open: [],
    pending: false,
    moves: 0,
    misses: 0,
    maxMisses: null,
    extraMisses,
    streak: 0,
    bestStreak: 0,
    score: 0,
    timeLeftMs: mode === 'blitz' ? CONFIG.blitzMs : null,
    previewLeftMs: 0,
    phase: 'preview',
  };
  return levelState(base, 1, rng);
}

/** Advance the preview countdown and the Blitz clock. */
export function tick(state: GameState, dtMs: number): { state: GameState; events: GameEvent[] } {
  if (state.phase === 'preview') {
    const left = state.previewLeftMs - dtMs;
    if (left > 0) return { state: { ...state, previewLeftMs: left }, events: [] };
    const cards = state.cards.map((c): Card => ({ ...c, face: 'down' }));
    return { state: { ...state, cards, previewLeftMs: 0, phase: 'playing' }, events: [] };
  }
  if (state.phase !== 'playing' || state.timeLeftMs === null) return { state, events: [] };
  const timeLeftMs = Math.max(0, state.timeLeftMs - dtMs);
  if (timeLeftMs > 0) return { state: { ...state, timeLeftMs }, events: [] };
  return {
    state: { ...state, timeLeftMs, phase: 'over' },
    events: [{ type: 'over', reason: 'time' }],
  };
}

const comboMultiplier = (streak: number): number =>
  Math.min(CONFIG.comboCap, 1 + CONFIG.comboStep * (streak - 1));

function withFaces(cards: Card[], indices: number[], face: CardFace): Card[] {
  return cards.map((c, i): Card => (indices.includes(i) ? { ...c, face } : c));
}

/** Clear bonus: a flat reward, more for later levels, and a little for every spare mistake. */
export function clearBonus(state: GameState): number {
  const spare = state.maxMisses === null ? 0 : Math.max(0, state.maxMisses - state.misses);
  return (
    CONFIG.clearBonus + state.level * CONFIG.clearBonusPerLevel + spare * CONFIG.perSpareMissPoints
  );
}

function onMatch(
  state: GameState,
  a: number,
  b: number,
): { state: GameState; events: GameEvent[] } {
  const streak = state.streak + 1;
  const points = Math.round(CONFIG.matchPoints * comboMultiplier(streak));
  const cards = withFaces(state.cards, [a, b], 'matched');
  let next: GameState = {
    ...state,
    cards,
    open: [],
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    score: state.score + points,
    timeLeftMs: state.timeLeftMs === null ? null : state.timeLeftMs + CONFIG.blitzMatchMs,
  };
  const events: GameEvent[] = [{ type: 'match', cells: [a, b], points, streak }];
  if (cards.every((c) => c.face === 'matched')) {
    const bonus = clearBonus(next);
    next = { ...next, score: next.score + bonus, phase: 'cleared' };
    events.push({ type: 'cleared', bonus });
  }
  return { state: next, events };
}

function onMismatch(
  state: GameState,
  a: number,
  b: number,
): { state: GameState; events: GameEvent[] } {
  const timeLeftMs =
    state.timeLeftMs === null ? null : Math.max(0, state.timeLeftMs - CONFIG.blitzMissMs);
  const next = { ...state, pending: true, misses: state.misses + 1, streak: 0, timeLeftMs };
  return { state: next, events: [{ type: 'mismatch', cells: [a, b] }] };
}

/** Turn a card up. Ignored unless it is face down, play is open and fewer than two are up. */
export function flip(state: GameState, index: number): { state: GameState; events: GameEvent[] } {
  const card = state.cards[index];
  if (state.phase !== 'playing' || state.pending || !card || card.face !== 'down')
    return { state, events: [] };
  const open = [...state.open, index];
  const cards = withFaces(state.cards, [index], 'up');
  const next: GameState = { ...state, cards, open };
  const first = open[0];
  if (open.length < 2 || first === undefined)
    return { state: next, events: [{ type: 'flip', index }] };
  const moved = { ...next, moves: next.moves + 1 };
  const same = state.cards[first]?.symbol === card.symbol;
  return same ? onMatch(moved, first, index) : onMismatch(moved, first, index);
}

/** After a mismatch has been shown: turn the pair back down, and end the run if the mistake budget is spent. */
export function settle(state: GameState): { state: GameState; events: GameEvent[] } {
  if (!state.pending) return { state, events: [] };
  const cards = withFaces(state.cards, state.open, 'down');
  const out = state.maxMisses !== null && state.misses > state.maxMisses;
  const next: GameState = {
    ...state,
    cards,
    open: [],
    pending: false,
    phase: out ? 'over' : state.phase,
  };
  return { state: next, events: out ? [{ type: 'over', reason: 'misses' }] : [] };
}

/** A new run dealt at `level`. */
export const atLevel = (state: GameState, level: number, rng: Rng): GameState =>
  levelState(state, level, rng);

/** Move on to the next level (endless modes). Blitz adds a little time. */
export function nextLevel(state: GameState, rng: Rng): GameState {
  const timeLeftMs = state.timeLeftMs === null ? null : state.timeLeftMs + CONFIG.blitzLevelMs;
  return levelState({ ...state, timeLeftMs }, state.level + 1, rng);
}

export const isFinished = (state: GameState): boolean =>
  state.phase === 'over' || (state.phase === 'cleared' && state.mode === 'daily');
