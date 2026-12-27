import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import type { Tile } from './types';

function randomValue(rng: Rng): number {
  return rng.pick(CONFIG.tileValues);
}

/** One full row of new tiles at `row`; ids run from `firstId`. */
function makeRow(row: number, firstId: number, rng: Rng): Tile[] {
  return Array.from({ length: CONFIG.cols }, (_, col) => ({
    id: firstId + col,
    value: randomValue(rng),
    row,
    col,
  }));
}

export function initBoard(rng: Rng): { tiles: Tile[]; nextId: number } {
  const tiles: Tile[] = [];
  let nextId = 1;
  for (let row = CONFIG.rows - CONFIG.initialRows; row < CONFIG.rows; row++) {
    tiles.push(...makeRow(row, nextId, rng));
    nextId += CONFIG.cols;
  }
  return { tiles, nextId };
}

/** Anything already on the top row means the next push would overflow the board. */
export const isOverflowing = (tiles: readonly Tile[]): boolean =>
  tiles.some((tile) => tile.row === 0);

/** Slide everything up one row and add a fresh row at the bottom. */
export function pushRow(
  tiles: readonly Tile[],
  nextId: number,
  rng: Rng,
): { tiles: Tile[]; nextId: number } {
  const lifted = tiles.map((tile) => ({ ...tile, row: tile.row - 1 }));
  return {
    tiles: [...lifted, ...makeRow(CONFIG.rows - 1, nextId, rng)],
    nextId: nextId + CONFIG.cols,
  };
}

/** Let every tile fall to rest at the bottom of its column. */
export function applyGravity(tiles: readonly Tile[]): Tile[] {
  const settled: Tile[] = [];
  for (let col = 0; col < CONFIG.cols; col++) {
    const column = tiles.filter((tile) => tile.col === col).sort((a, b) => b.row - a.row);
    column.forEach((tile, index) => settled.push({ ...tile, row: CONFIG.rows - 1 - index }));
  }
  return settled;
}

export function sumOf(tiles: readonly Tile[], ids: readonly number[]): number {
  return tiles.reduce((total, tile) => (ids.includes(tile.id) ? total + tile.value : total), 0);
}

/** True when a tile sits in one of the top rows (the player is about to lose). */
export const inDanger = (tiles: readonly Tile[]): boolean =>
  tiles.some((tile) => tile.row < CONFIG.dangerRows);
