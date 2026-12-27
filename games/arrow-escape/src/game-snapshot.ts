import { TIMING } from './config';
import { createBoardState } from './logic/grid';
import { resolveLevelForMode } from './logic/levels';
import type { ArrowEntity, BoardState, GameMode } from './logic/types';

export interface SavedGameState {
  readonly mode: GameMode;
  readonly seed: string;
  readonly roomNumber: number;
  readonly score: number;
  readonly elapsedMs: number;
  readonly blitzRemainingMs: number;
  readonly streak: number;
  readonly showGuides?: boolean;
  readonly board: BoardState;
  /** Points each escape in this room paid, so undo and reset can take them back. */
  readonly gains?: number[];
}

export type StatusTone = 'neutral' | 'accent' | 'success' | 'danger';

export interface SessionState {
  mode: GameMode;
  seed: string;
  roomNumber: number;
  roomTitle: string;
  score: number;
  elapsedMs: number;
  blitzRemainingMs: number;
  streak: number;
  board: BoardState;
  gains: number[];
  winTimer: number;
  gameOver: boolean;
  showGuides: boolean;
  hintArrowId: string | null;
  hintTimer: number;
  statusText: string;
  statusTone: StatusTone;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null;
}

function isValidMode(mode: unknown): mode is GameMode {
  return mode === 'levels' || mode === 'blitz' || mode === 'daily';
}

function isArrowArray(val: unknown): val is readonly ArrowEntity[] {
  return Array.isArray(val);
}

export function serializeSnapshot(s: SessionState): SavedGameState {
  return {
    mode: s.mode,
    seed: s.seed,
    roomNumber: s.roomNumber,
    score: s.score,
    elapsedMs: s.elapsedMs,
    blitzRemainingMs: s.blitzRemainingMs,
    streak: s.streak,
    showGuides: s.showGuides,
    board: s.board,
    gains: s.gains,
  };
}

export function parseSnapshot(raw: unknown): SavedGameState | null {
  if (!isRecord(raw) || !isValidMode(raw['mode']) || typeof raw['seed'] !== 'string') {
    return null;
  }
  const board = raw['board'];
  if (!isRecord(board) || !isArrowArray(board['arrows']) || !isArrowArray(board['initialArrows'])) {
    return null;
  }
  return raw as unknown as SavedGameState;
}

export function createSessionState(
  mode: GameMode,
  seed: string,
  maxLives: number = TIMING.maxLives,
): SessionState {
  const session: SessionState = {
    mode,
    seed,
    roomNumber: 1,
    roomTitle: 'First Exit',
    score: 0,
    elapsedMs: 0,
    blitzRemainingMs: TIMING.blitzStartMs,
    streak: 0,
    board: createBoardState({ rows: 4, cols: 4, arrows: [], maxLives }),
    gains: [],
    winTimer: 0,
    gameOver: false,
    showGuides: false,
    hintArrowId: null,
    hintTimer: 0,
    statusText: 'Tap an unblocked arrow',
    statusTone: 'neutral',
    bannerTitle: null,
    bannerSubtitle: null,
  };
  return populateRoom(session, 1);
}

export function populateRoom(session: SessionState, room: number): SessionState {
  const level = resolveLevelForMode(session.mode, room, session.seed);
  session.roomNumber = level.roomNumber;
  session.roomTitle = level.title;
  session.board = createBoardState({
    rows: level.rows,
    cols: level.cols,
    arrows: level.arrows,
    maxLives: session.board.maxLives,
  });
  session.gains = [];
  session.winTimer = 0;
  session.hintArrowId = null;
  session.hintTimer = 0;
  session.bannerTitle = null;
  session.bannerSubtitle = null;
  session.statusText = 'Tap an unblocked arrow';
  session.statusTone = 'neutral';
  return session;
}

export function restoreFromSnapshot(snap: SavedGameState): SessionState {
  const level = resolveLevelForMode(snap.mode, snap.roomNumber, snap.seed);
  return {
    mode: snap.mode,
    seed: snap.seed,
    roomNumber: snap.roomNumber,
    roomTitle: level.title,
    score: snap.score,
    elapsedMs: snap.elapsedMs,
    blitzRemainingMs: snap.blitzRemainingMs,
    streak: snap.streak,
    board: snap.board,
    gains: snap.gains ?? [],
    winTimer: 0,
    gameOver: false,
    showGuides: Boolean(snap.showGuides),
    hintArrowId: null,
    hintTimer: 0,
    statusText: 'Resumed',
    statusTone: 'accent',
    bannerTitle: null,
    bannerSubtitle: null,
  };
}

export function markSessionCleared(s: SessionState): number {
  s.streak += 1;
  const bonus = 150 + s.board.lives * 40 + (s.mode === 'blitz' ? s.streak * 25 : 0);
  s.score += bonus;
  if (s.mode === 'blitz') {
    s.blitzRemainingMs += TIMING.blitzBonusMs;
  }
  s.hintArrowId = null;
  s.hintTimer = 0;
  s.statusText = 'Cleared!';
  s.statusTone = 'success';
  s.bannerTitle = 'Room Cleared!';
  s.bannerSubtitle = `+${bonus} pts`;
  s.winTimer = TIMING.winDelaySec;
  return bonus;
}

/** Takes back what this room has paid so far: it is about to be played again. */
export function refundRoom(s: SessionState): void {
  s.score -= s.gains.reduce((sum, points) => sum + points, 0);
  s.gains = [];
}

export function retrySessionAfterGameOver(s: SessionState): SessionState {
  if (s.mode === 'blitz') {
    return createSessionState('blitz', `${s.seed}-retry`, s.board.maxLives);
  }
  s.gameOver = false;
  refundRoom(s);
  return populateRoom(s, s.roomNumber);
}

export function finishSession(s: SessionState, title: string, subtitle: string): void {
  s.gameOver = true;
  s.bannerTitle = title;
  s.bannerSubtitle = subtitle;
  s.statusText = title;
  s.statusTone = s.board.lives <= 0 ? 'danger' : 'success';
}
