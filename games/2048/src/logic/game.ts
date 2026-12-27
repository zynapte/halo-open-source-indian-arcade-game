import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { hasMoves, slideTiles } from './slide';
import type { Direction, GameState, MoveOutcome, Snapshot, Tile } from './types';

export type { Direction, GameState, MoveOutcome, Tile } from './types';

/** Random empty cell for a new tile, or null when the board is full. */
function spawnTile(tiles: readonly Tile[], size: number, nextId: number, rng: Rng): Tile | null {
  const taken = new Set(tiles.map((t) => t.row * size + t.col));
  const free: number[] = [];
  for (let cell = 0; cell < size * size; cell++) if (!taken.has(cell)) free.push(cell);
  if (free.length === 0) return null;
  const cell = rng.pick(free);
  const value = rng.chance(CONFIG.fourProbability) ? 4 : 2;
  return { id: nextId, value, row: Math.floor(cell / size), col: cell % size };
}

export function highestTile(tiles: readonly Tile[]): number {
  return tiles.reduce((best, tile) => Math.max(best, tile.value), 0);
}

/** Start a fresh board with two tiles. Spawns use per-move forks so undo cannot reroll them. */
export function createGame(mode: string, rng: Rng, size: number = CONFIG.gridSize): GameState {
  const first = spawnTile([], size, 1, rng.fork('spawn-0a')) as Tile;
  const second = spawnTile([first], size, 2, rng.fork('spawn-0b')) as Tile;
  return {
    size,
    tiles: [first, second],
    score: 0,
    moves: 0,
    nextId: 3,
    status: 'playing',
    keepPlaying: false,
    undosLeft: CONFIG.undosPerMode[mode] ?? 0,
    previous: null,
  };
}

const snapshotOf = (state: GameState): Snapshot => ({
  tiles: state.tiles,
  score: state.score,
  moves: state.moves,
  nextId: state.nextId,
});

function nextStatus(state: GameState, tiles: readonly Tile[]): GameState['status'] {
  if (!hasMoves(tiles, state.size)) return 'over';
  const reachedWin = highestTile(tiles) >= CONFIG.winValue;
  return reachedWin && !state.keepPlaying ? 'won' : 'playing';
}

/** Apply one move. Returns the same state (moved: false) when nothing can slide. */
export function applyMove(state: GameState, direction: Direction, rng: Rng): MoveOutcome {
  const noChange: MoveOutcome = {
    state,
    tiles: state.tiles as Tile[],
    absorbed: [],
    merged: [],
    gained: 0,
    moved: false,
    spawned: null,
  };
  if (state.status !== 'playing') return noChange;

  const slide = slideTiles(state.tiles, state.size, direction);
  if (!slide.moved) return noChange;

  const spawned = spawnTile(
    slide.tiles,
    state.size,
    state.nextId,
    rng.fork(`spawn-${state.moves + 1}`),
  );
  const tiles = spawned ? [...slide.tiles, spawned] : slide.tiles;
  const moved: GameState = {
    ...state,
    tiles,
    score: state.score + slide.gained,
    moves: state.moves + 1,
    nextId: state.nextId + (spawned ? 1 : 0),
    previous: snapshotOf(state),
  };
  return { ...slide, tiles, state: { ...moved, status: nextStatus(moved, tiles) }, spawned };
}

/** Step back one move, spending an undo charge. Returns null when not allowed. */
export function undoMove(state: GameState): GameState | null {
  if (!state.previous || state.undosLeft <= 0 || state.status === 'over') return null;
  return {
    ...state,
    ...state.previous,
    status: 'playing',
    undosLeft: state.undosLeft - 1,
    previous: null,
  };
}

/** After reaching the winning tile, let the player carry on. */
export function continuePlaying(state: GameState): GameState {
  if (state.status !== 'won') return state;
  return {
    ...state,
    status: nextStatus({ ...state, keepPlaying: true }, state.tiles),
    keepPlaying: true,
  };
}

/** Forfeit a won game to bank the score (also used when the clock runs out). */
export function finish(state: GameState): GameState {
  return { ...state, status: 'over' };
}
