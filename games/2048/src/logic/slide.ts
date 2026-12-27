import type { Absorbed, Direction, SlideResult, Tile } from './types';

interface LineMap {
  /** Which line (row or column) a tile belongs to. */
  lineOf: (tile: Tile) => number;
  /** Position of a tile along its line, 0 = the edge it slides toward. */
  rankOf: (tile: Tile, size: number) => number;
  place: (line: number, slot: number, size: number) => { row: number; col: number };
}

const MAPS: Record<Direction, LineMap> = {
  left: {
    lineOf: (t) => t.row,
    rankOf: (t) => t.col,
    place: (line, slot) => ({ row: line, col: slot }),
  },
  right: {
    lineOf: (t) => t.row,
    rankOf: (t, size) => size - 1 - t.col,
    place: (line, slot, size) => ({ row: line, col: size - 1 - slot }),
  },
  up: {
    lineOf: (t) => t.col,
    rankOf: (t) => t.row,
    place: (line, slot) => ({ row: slot, col: line }),
  },
  down: {
    lineOf: (t) => t.col,
    rankOf: (t, size) => size - 1 - t.row,
    place: (line, slot, size) => ({ row: size - 1 - slot, col: line }),
  },
};

interface LineOutcome {
  tiles: Tile[];
  absorbed: Absorbed[];
  merged: { id: number; value: number }[];
  gained: number;
}

/** Slide and merge one line. Each tile merges at most once per move; the leading tile survives. */
function slideLine(line: Tile[], lineIndex: number, size: number, map: LineMap): LineOutcome {
  const result: LineOutcome = { tiles: [], absorbed: [], merged: [], gained: 0 };
  let lastMergedId = -1;
  for (const tile of line) {
    const last = result.tiles[result.tiles.length - 1];
    if (last && last.value === tile.value && last.id !== lastMergedId) {
      const value = last.value * 2;
      result.tiles[result.tiles.length - 1] = { ...last, value };
      result.absorbed.push({ id: tile.id, row: last.row, col: last.col });
      result.merged.push({ id: last.id, value });
      result.gained += value;
      lastMergedId = last.id;
      continue;
    }
    const { row, col } = map.place(lineIndex, result.tiles.length, size);
    result.tiles.push({ ...tile, row, col });
  }
  return result;
}

/** Pure move: returns the new tiles plus what the view needs to animate. Input is never mutated. */
export function slideTiles(
  tiles: readonly Tile[],
  size: number,
  direction: Direction,
): SlideResult {
  const map = MAPS[direction];
  const lines: Tile[][] = Array.from({ length: size }, () => []);
  for (const tile of tiles) lines[map.lineOf(tile)]?.push(tile);

  const next: Tile[] = [];
  const absorbed: Absorbed[] = [];
  const merged: SlideResult['merged'] = [];
  let gained = 0;

  lines.forEach((line, index) => {
    line.sort((a, b) => map.rankOf(a, size) - map.rankOf(b, size));
    const outcome = slideLine(line, index, size, map);
    next.push(...outcome.tiles);
    absorbed.push(...outcome.absorbed);
    merged.push(...outcome.merged);
    gained += outcome.gained;
  });

  const moved = absorbed.length > 0 || next.some((tile) => !sameCell(tile, tiles));
  return { tiles: next, absorbed, merged, gained, moved };
}

function sameCell(tile: Tile, before: readonly Tile[]): boolean {
  return before.some((old) => old.id === tile.id && old.row === tile.row && old.col === tile.col);
}

/** True when at least one move would change the board. */
export function hasMoves(tiles: readonly Tile[], size: number): boolean {
  if (tiles.length < size * size) return true;
  return (['up', 'down', 'left', 'right'] as const).some(
    (direction) => slideTiles(tiles, size, direction).moved,
  );
}
