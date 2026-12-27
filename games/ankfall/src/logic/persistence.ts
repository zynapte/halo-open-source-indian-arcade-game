import { Grid } from '@halo/game-utils';
import { CONFIG } from '../config';
import { emptyBoard } from './board';
import { fits } from './piece';
import type { GameState, Piece, Tile } from './types';

interface SavedTile extends Tile {
  x: number;
  y: number;
}

type Counters = Omit<GameState, 'board' | 'piece' | 'mode' | 'seed' | 'status'>;

export interface SavedRun {
  version: 1;
  mode: string;
  seed: string;
  piece: Piece;
  tiles: SavedTile[];
  counters: Counters;
}

const COUNTER_KEYS = [
  'spawned',
  'locked',
  'score',
  'level',
  'target',
  'cashed',
  'bestChain',
  'highest',
  'lockResets',
  'nextId',
] as const;

/** Clocks add up fractional frame steps, so they are rarely whole numbers. */
const CLOCK_KEYS = ['gravityMs', 'lockMs', 'elapsedMs'] as const;

export function serializeRun(state: GameState): SavedRun {
  const { board, piece, mode, seed, ...counters } = state;
  const tiles = board
    .entries()
    .map(({ x, y, value }) => ({ x, y, id: value.id, value: value.value }));
  return {
    version: 1,
    mode,
    seed,
    piece: { ...piece },
    tiles,
    counters: counters as unknown as Counters,
  };
}

const isInt = (value: unknown): value is number => Number.isInteger(value);

function isSavedTile(tile: SavedTile): boolean {
  const inside =
    isInt(tile.x) &&
    tile.x >= 0 &&
    tile.x < CONFIG.cols &&
    isInt(tile.y) &&
    tile.y >= 0 &&
    tile.y < CONFIG.rows;
  return inside && isInt(tile.id) && isInt(tile.value) && tile.value >= 1;
}

function hasValidShape(saved: SavedRun): boolean {
  return (
    saved.version === 1 &&
    typeof saved.seed === 'string' &&
    Array.isArray(saved.tiles) &&
    saved.tiles.every(isSavedTile) &&
    COUNTER_KEYS.every((key) => isInt(saved.counters?.[key])) &&
    CLOCK_KEYS.every((key) => Number.isFinite(saved.counters?.[key]))
  );
}

/** Validate untrusted saved data; null when it cannot be trusted. */
export function restoreRun(saved: SavedRun | null | undefined): GameState | null {
  if (!saved || !hasValidShape(saved)) return null;
  const board = saved.tiles.reduce<Grid<Tile>>(
    (grid, t) => grid.set(t.x, t.y, { id: t.id, value: t.value }),
    emptyBoard(),
  );
  const piece = saved.piece;
  if (board.entries().length !== saved.tiles.length) return null;
  if (!piece?.spec || !isInt(piece.x) || !isInt(piece.y) || !fits(board, piece)) return null;
  return { ...saved.counters, mode: saved.mode, seed: saved.seed, board, piece, status: 'playing' };
}
