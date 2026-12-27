import { arena, CONFIG } from '../config';
import type { GameState } from './game';
import type { Marble } from './physics';

export interface SavedRun {
  version: 1;
  state: GameState;
}

export const serializeRun = (state: GameState): SavedRun => ({
  version: 1,
  state: JSON.parse(JSON.stringify(state)) as GameState,
});

const isCount = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

const isTarget = (m: Marble): boolean =>
  m.kind === 'target' &&
  isCount(m.id) &&
  finite(m.x) &&
  finite(m.y) &&
  m.x >= 0 &&
  m.x <= CONFIG.width &&
  m.y >= 0 &&
  m.y <= arena.height;

/** Validate untrusted saved data; null when it cannot be trusted. Marbles come back at rest. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 1 || typeof s.seed !== 'string') return null;
  if (
    ![s.level, s.shotsLeft, s.score, s.totalOut, s.bestShot, s.nextId].every(isCount) ||
    s.level < 1
  )
    return null;
  if (!Array.isArray(s.marbles) || s.marbles.length === 0 || !s.marbles.every(isTarget))
    return null;
  const marbles = s.marbles.map((m) => ({ ...m, vx: 0, vy: 0 }));
  return { ...s, marbles, phase: 'aim', shotOuts: 0, rollMs: 0 };
}
