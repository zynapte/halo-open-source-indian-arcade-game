import { CONFIG } from '../config';
import type { Cell, Dir, GameState } from './game';

export interface SavedRun {
  version: 1;
  state: GameState;
}

const DIRS: readonly Dir[] = ['up', 'down', 'left', 'right'];
const int = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

function cellOk(c: Cell | undefined, s: GameState): boolean {
  return !!c && int(c.x) && int(c.y) && c.x < s.cols && c.y < s.rows;
}

function bodyOk(s: GameState): boolean {
  if (!Array.isArray(s.snake) || s.snake.length < 1 || !s.snake.every((c) => cellOk(c, s)))
    return false;
  return new Set(s.snake.map((c) => `${c.x},${c.y}`)).size === s.snake.length;
}

function dirsOk(s: GameState): boolean {
  return (
    DIRS.includes(s.dir) &&
    Array.isArray(s.queue) &&
    s.queue.length <= CONFIG.maxQueue &&
    s.queue.every((d) => DIRS.includes(d))
  );
}

function itemsOk(s: GameState): boolean {
  const bonus = !s.bonus || (cellOk(s.bonus, s) && s.bonus.msLeft > 0);
  return bodyOk(s) && cellOk(s.food, s) && bonus;
}

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const s = saved?.state;
  if (!s || saved.version !== 1 || typeof s.seed !== 'string') return null;
  if (![s.cols, s.rows, s.eaten, s.score].every(int) || s.cols !== CONFIG.cols) return null;
  return dirsOk(s) && itemsOk(s) && s.alive ? s : null;
}

export const serializeRun = (state: GameState): SavedRun => ({
  version: 1,
  state: JSON.parse(JSON.stringify(state)) as GameState,
});
