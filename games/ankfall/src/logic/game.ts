import type { Rng } from '@halo/game-sdk';
import { CONFIG, gravityFor } from '../config';
import { emptyBoard } from './board';
import { cellsOf, fits, landingY, operatorTarget, rotated, shifted, specAt, spawn } from './piece';
import { resolveBoard } from './resolve';
import type { Board, GameState, LockResult, OpKind, Piece, Resolution, Step } from './types';

export function createGame(mode: string, seed: string, rng: Rng): GameState {
  return {
    mode,
    seed,
    board: emptyBoard(),
    piece: spawn(specAt(rng, 0)),
    spawned: 1,
    locked: 0,
    score: 0,
    level: 1,
    target: CONFIG.startTarget,
    cashed: 0,
    bestChain: 0,
    highest: 0,
    gravityMs: 0,
    lockMs: 0,
    lockResets: 0,
    elapsedMs: 0,
    nextId: 1,
    status: 'playing',
  };
}

export const isGrounded = (state: GameState): boolean =>
  !fits(state.board, shifted(state.piece, 0, 1));

/** Preview of the pieces after the current one, soonest first. */
export const upcoming = (state: GameState, rng: Rng): Piece[] =>
  Array.from({ length: CONFIG.nextCount }, (_, i) => spawn(specAt(rng, state.spawned + i)));

/** A move or turn while resting restarts the lock timer, a limited number of times. */
function refreshLock(state: GameState): GameState {
  if (!isGrounded(state) || state.lockResets >= CONFIG.maxLockResets) return state;
  return { ...state, lockMs: 0, lockResets: state.lockResets + 1 };
}

export function move(state: GameState, dx: number): GameState {
  if (state.status !== 'playing') return state;
  const piece = shifted(state.piece, dx, 0);
  if (!fits(state.board, piece)) return state;
  return refreshLock({ ...state, piece });
}

export function rotate(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  const piece = rotated(state.board, state.piece);
  return piece ? refreshLock({ ...state, piece }) : state;
}

/** One row down by hand (scores a point). Same state when resting. */
export function softStep(state: GameState): GameState {
  if (state.status !== 'playing' || isGrounded(state)) return state;
  return {
    ...state,
    piece: shifted(state.piece, 0, 1),
    score: state.score + CONFIG.scores.softDrop,
  };
}

function applyOperator(board: Board, op: OpKind, at: { x: number; y: number }): Board | null {
  const tile = board.get(at.x, at.y);
  if (!tile) return null;
  const value = op === 'mul2' ? tile.value * 2 : op === 'add1' ? tile.value + 1 : tile.value / 2;
  return Number.isInteger(value) ? board.set(at.x, at.y, { id: tile.id, value }) : null;
}

/** Place the piece on the board: tiles for a pair, a change to the top tile for an operator. */
function placePiece(state: GameState): { board: Board; lead: Step[]; nextId: number } {
  const { piece } = state;
  let id = state.nextId;
  let board = state.board;
  if (piece.spec.kind === 'pair') {
    for (const { pos, value } of cellsOf(piece))
      board = board.set(pos.x, pos.y, { id: id++, value: value as number });
    return { board, lead: [lead('place', board)], nextId: id };
  }
  const at = operatorTarget(board, piece);
  const changed = at ? applyOperator(board, piece.spec.op, at) : null;
  if (!changed || !at) return { board, lead: [lead('op', board)], nextId: id };
  const tileId = changed.get(at.x, at.y)?.id;
  return {
    board: changed,
    lead: [{ ...lead('op', changed), changed: tileId ? [tileId] : [] }],
    nextId: id,
  };
}

const lead = (kind: Step['kind'], board: Board): Step => ({
  kind,
  board,
  removed: [],
  changed: [],
  chain: 0,
  points: 0,
});

const highestOf = (board: Board): number =>
  board.entries().reduce((best, { value }) => Math.max(best, value.value), 0);

/** The state after a piece locked and its resolution finished: score, level, next piece. */
function afterResolution(state: GameState, resolved: Resolution, rng: Rng): GameState {
  const locked = state.locked + 1;
  const piece = spawn(specAt(rng, state.spawned));
  return {
    ...state,
    board: resolved.board,
    piece,
    spawned: state.spawned + 1,
    locked,
    level: (state.startLevel ?? 1) + Math.floor(locked / CONFIG.piecesPerLevel),
    score: state.score + resolved.points,
    target: resolved.target,
    cashed: state.cashed + resolved.cashed,
    bestChain: Math.max(state.bestChain, resolved.chain),
    highest: Math.max(state.highest, highestOf(resolved.board)),
    nextId: resolved.nextId,
    gravityMs: 0,
    lockMs: 0,
    lockResets: 0,
    status: fits(resolved.board, piece) ? 'playing' : 'over',
  };
}

/** Lock the falling piece, resolve merges and cash-outs, then spawn the next piece. */
export function lockPiece(state: GameState, rng: Rng): LockResult {
  if (cellsOf(state.piece).some(({ pos }) => pos.y < 0)) {
    return {
      state: { ...state, status: 'over' },
      steps: [],
      points: 0,
      chain: 0,
      cashed: 0,
      levelUp: false,
    };
  }
  const placed = placePiece(state);
  const resolved = resolveBoard(placed.board, state.target, placed.nextId, placed.lead);
  const next = afterResolution(state, resolved, rng);
  return {
    state: next,
    steps: resolved.steps,
    points: resolved.points,
    chain: resolved.chain,
    cashed: resolved.cashed,
    levelUp: next.level > state.level,
  };
}

export function hardDrop(state: GameState, rng: Rng): { rows: number; result: LockResult } | null {
  if (state.status !== 'playing') return null;
  const y = landingY(state.board, state.piece);
  const rows = y - state.piece.y;
  const dropped = {
    ...state,
    piece: { ...state.piece, y },
    score: state.score + rows * CONFIG.scores.hardDrop,
  };
  return { rows, result: lockPiece(dropped, rng) };
}

/** Advance gravity, the lock delay and the clock. Returns a result when a piece locked. */
export function tick(
  state: GameState,
  dtMs: number,
  soft: boolean,
  rng: Rng,
): { state: GameState; result: LockResult | null } {
  if (state.status !== 'playing') return { state, result: null };
  let next: GameState = { ...state, elapsedMs: state.elapsedMs + dtMs };
  const gravity = gravityFor(next.level);
  const interval = soft ? Math.max(CONFIG.minSoftDropMs, gravity / CONFIG.softDropFactor) : gravity;
  next = { ...next, gravityMs: next.gravityMs + dtMs };
  while (next.gravityMs >= interval && !isGrounded(next)) {
    next = { ...next, gravityMs: next.gravityMs - interval, piece: shifted(next.piece, 0, 1) };
    if (soft) next = { ...next, score: next.score + CONFIG.scores.softDrop };
  }
  if (!isGrounded(next)) return { state: { ...next, lockMs: 0 }, result: null };
  next = { ...next, gravityMs: 0, lockMs: next.lockMs + dtMs };
  if (next.lockMs < CONFIG.lockDelayMs) return { state: next, result: null };
  const result = lockPiece(next, rng);
  return { state: result.state, result };
}

/** A new run that begins at `level`, so pieces fall as fast as they would there. */
export const atLevel = (state: GameState, level: number): GameState => ({
  ...state,
  level,
  startLevel: level,
});
