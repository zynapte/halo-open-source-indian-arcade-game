import type { Rng } from '@halo/game-sdk';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { createGame } from '../src/logic/game';
import type { GameState, Tile } from '../src/logic/types';

export const rng = (seed = 'pp'): Rng => createRng(seed);

/** Tiles from rows of digits (top row first, bottom-aligned); `.` is empty. */
export function tilesFrom(rows: string[]): Tile[] {
  const tiles: Tile[] = [];
  const offset = CONFIG.rows - rows.length;
  let id = 1;
  rows.forEach((text, r) =>
    [...text].forEach((ch, col) => {
      if (ch !== '.') tiles.push({ id: id++, value: Number(ch), row: offset + r, col });
    }),
  );
  return tiles;
}

export function stateWith(
  rows: string[],
  over: Partial<GameState> = {},
  mode = 'classic',
): GameState {
  const base = createGame(mode, 'seed', rng());
  const tiles = tilesFrom(rows);
  return { ...base, tiles, nextId: tiles.length + 1, ...over };
}

export const idOf = (state: GameState, row: number, col: number): number =>
  state.tiles.find((t) => t.row === row && t.col === col)!.id;
