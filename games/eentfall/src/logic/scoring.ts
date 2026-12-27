import { CONFIG } from '../config';
import type { Spin } from './spin';

export interface ClearInput {
  lines: number;
  spin: Spin;
  perfect: boolean;
  /** Previous qualifying clear was also "difficult" (four lines or T-spin line clear). */
  backToBack: boolean;
  /** Consecutive line clears before this one. */
  combo: number;
  level: number;
}

export interface ClearScore {
  points: number;
  label: string;
  difficult: boolean;
}

const PLAIN = [0, 100, 300, 500, 800];
const MINI = [100, 200, 400];
const FULL = [400, 800, 1200, 1600];
const PERFECT = [0, 800, 1200, 1800, 2000];
const NAMES = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'QUAD'];

function basePoints(lines: number, spin: Spin): number {
  if (spin === 'full') return FULL[lines] ?? 0;
  if (spin === 'mini') return MINI[lines] ?? 0;
  return PLAIN[lines] ?? 0;
}

function describe({ lines, spin, perfect }: ClearInput, backToBackApplied: boolean): string {
  const spinText = spin === 'none' ? '' : `T-SPIN${spin === 'mini' ? ' MINI' : ''}`;
  const clearText = NAMES[lines] ?? '';
  const parts = [backToBackApplied ? 'B2B' : '', spinText, clearText].filter(Boolean);
  const text = parts.join(' ');
  return perfect ? `PERFECT CLEAR ${text}`.trim() : text;
}

/** Points and banner text for one piece lock (0 lines is valid for T-spins). */
export function scoreClear(input: ClearInput): ClearScore {
  const { lines, spin, perfect, backToBack, combo, level } = input;
  const difficult = lines === 4 || (spin !== 'none' && lines > 0);
  const applyB2B = difficult && backToBack;
  let points = basePoints(lines, spin) * level;
  if (applyB2B) points = Math.floor(points * CONFIG.scores.backToBack);
  if (lines > 0) points += CONFIG.scores.combo * combo * level;
  if (perfect) points += (PERFECT[lines] ?? 0) * level;
  return { points, label: describe(input, applyB2B), difficult };
}

/** Sprint ranks by time: faster finish = higher score; a failed run scores by lines cleared. */
export function sprintScore(won: boolean, elapsedMs: number, lines: number): number {
  if (!won) return lines * CONFIG.sprintLossPerLine;
  const centiseconds = Math.round(elapsedMs / 10);
  return Math.max(CONFIG.sprintMinScore, CONFIG.sprintBaseScore - centiseconds);
}

/** Lines that end a run in victory for a mode; daily has no line target. */
export function winTarget(mode: string): number {
  if (mode === 'sprint') return CONFIG.sprintTargetLines;
  // Marathon is endless: levels keep counting and gravity stops speeding up at level 15.
  return Infinity;
}
