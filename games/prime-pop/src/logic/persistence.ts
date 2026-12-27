import { CONFIG } from '../config';
import type { GameState, Tile } from './types';

export interface SavedRun {
  version: 1;
  state: GameState;
}

export function serializeRun(state: GameState): SavedRun {
  return { version: 1, state: JSON.parse(JSON.stringify(state)) as GameState };
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function isTile(value: unknown): value is Tile {
  const tile = value as Tile | null;
  return (
    !!tile &&
    Number.isInteger(tile.id) &&
    Number.isInteger(tile.value) &&
    tile.value >= 1 &&
    Number.isInteger(tile.row) &&
    tile.row >= 0 &&
    tile.row < CONFIG.rows &&
    Number.isInteger(tile.col) &&
    tile.col >= 0 &&
    tile.col < CONFIG.cols
  );
}

const COUNTERS = [
  'score',
  'combo',
  'comboMs',
  'bestCombo',
  'highestPrime',
  'primesPopped',
  'spawnMs',
  'timeLeftMs',
  'elapsedMs',
  'rowsSpawned',
  'nextId',
  'hints',
] as const;

function hasValidCounters(state: GameState): boolean {
  return COUNTERS.every((key) => isNumber(state[key])) && state.hints <= CONFIG.hintsMax;
}

function hasValidTiles(state: GameState): boolean {
  if (!Array.isArray(state.tiles) || !state.tiles.every(isTile)) return false;
  return new Set(state.tiles.map((tile) => `${tile.row},${tile.col}`)).size === state.tiles.length;
}

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  const state = saved?.state;
  if (!state || saved.version !== 1 || typeof state.seed !== 'string') return null;
  if (!hasValidTiles(state) || !hasValidCounters(state)) return null;
  const ids = new Set(state.tiles.map((tile) => tile.id));
  const selected = (state.selected ?? []).filter((id) => ids.has(id));
  const discovered = Array.isArray(state.discovered) ? state.discovered.filter(isNumber) : [];
  return { ...state, selected, discovered, assisted: false, status: 'playing', overReason: null };
}
