import type { GameResult } from '@halo/game-sdk';
import { TIMING } from './config';
import { refundRoom, type SessionState, type StatusTone } from './game-snapshot';
import { buildHudViewModel } from './hud-model';
import { attemptReport } from './room-rules';
import { findFirstFreeArrow, resetBoard, undoMove } from './logic/grid';

/** Points for an arrow getting out, remembered so they can be taken back. */
export function payEscape(s: SessionState, rayLength: number): void {
  const points = 50 + rayLength * 10;
  s.score += points;
  s.gains.push(points);
}

export function setStatus(s: SessionState, text: string, tone: StatusTone): void {
  s.statusText = text;
  s.statusTone = tone;
}

export function clearHint(s: SessionState): void {
  s.hintArrowId = null;
  s.hintTimer = 0;
}

/** Counts the hint highlight down and drops it when it runs out. */
export function tickHint(s: SessionState, dtSec: number): void {
  if (s.hintTimer <= 0) return;
  s.hintTimer = Math.max(0, s.hintTimer - dtSec);
  if (s.hintTimer === 0) s.hintArrowId = null;
}

/** Counts the blitz clock down. True once time is up. */
export function tickBlitz(s: SessionState, dtMs: number): boolean {
  s.blitzRemainingMs = Math.max(0, s.blitzRemainingMs - dtMs);
  return s.blitzRemainingMs <= 0;
}

/** Highlights an arrow that can leave right now. False when none can. */
export function applyHint(s: SessionState): boolean {
  const free = findFirstFreeArrow(s.board.arrows, s.board.rows, s.board.cols);
  if (!free) return false;
  s.hintArrowId = free.id;
  s.hintTimer = TIMING.hintDurationSec;
  setStatus(s, 'Hint highlighted', 'accent');
  return true;
}

export function applyGuideToggle(s: SessionState): void {
  s.showGuides = !s.showGuides;
  setStatus(s, s.showGuides ? 'Guides on' : 'Guides off', s.showGuides ? 'accent' : 'neutral');
}

/** Takes back the last move. False when there is nothing to undo. */
export function applyUndo(s: SessionState): boolean {
  const next = undoMove(s.board);
  if (!next) return false;
  s.board = next;
  s.score -= s.gains.pop() ?? 0;
  clearHint(s);
  setStatus(s, 'Move undone', 'accent');
  return true;
}

export function applyReset(s: SessionState): void {
  s.board = resetBoard(s.board);
  refundRoom(s);
  clearHint(s);
  setStatus(s, 'Room reset', 'neutral');
}

interface SceneProps {
  board: SessionState['board'];
  hud: ReturnType<typeof buildHudViewModel>;
  showGuides: boolean;
  hintArrowId: string | null;
  hintTimer: number;
  bannerTitle: string | null;
  bannerSubtitle: string | null;
}

/** The part of the session the renderer draws, in the shape it expects. */
export function sceneProps(s: SessionState): SceneProps {
  return {
    board: s.board,
    hud: buildHudViewModel(s),
    showGuides: s.showGuides,
    hintArrowId: s.hintArrowId,
    hintTimer: s.hintTimer,
    bannerTitle: s.bannerTitle,
    bannerSubtitle: s.bannerSubtitle,
  };
}

/** What the shell is told when a run ends. */
export function runResult(s: SessionState, cleared: boolean): GameResult {
  return {
    score: s.score,
    durationMs: s.elapsedMs,
    mode: s.mode,
    seed: s.seed,
    ...attemptReport(s.mode, s.roomNumber, cleared),
  };
}
