import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { colOf, findRuns, idx, plain, rowOf, SIZE, type Run } from './board';
import type { Board, Candy, ClearResult, FireEvent } from './types';

const { cols: COLS, rows: ROWS } = CONFIG;

interface Group {
  cells: Set<number>;
  kind: number;
  runs: Run[];
}

/** Merge runs of one colour that share a cell (this is how L and T shapes appear). */
function groupRuns(runs: Run[]): Group[] {
  const groups: Group[] = [];
  for (const run of runs) {
    const touching = groups.filter(
      (g) => g.kind === run.kind && run.cells.some((c) => g.cells.has(c)),
    );
    const merged: Group = { cells: new Set(run.cells), kind: run.kind, runs: [run] };
    for (const g of touching) {
      g.cells.forEach((c) => merged.cells.add(c));
      merged.runs.push(...g.runs);
      groups.splice(groups.indexOf(g), 1);
    }
    groups.push(merged);
  }
  return groups;
}

function specialFor(group: Group): Candy | null {
  const hasH = group.runs.some((r) => r.dir === 'h');
  const hasV = group.runs.some((r) => r.dir === 'v');
  const longest = Math.max(...group.runs.map((r) => r.cells.length));
  if (hasH && hasV) return { kind: group.kind, special: 'wrap' };
  if (longest >= 5) return { kind: -1, special: 'bomb' };
  if (longest === 4) {
    // A horizontal four makes a candy that clears its column, and vice versa.
    return { kind: group.kind, special: hasH ? 'v' : 'h' };
  }
  return null;
}

function around(col: number, row: number): number[] {
  const out: number[] = [];
  for (let r = Math.max(0, row - 1); r <= Math.min(ROWS - 1, row + 1); r += 1) {
    for (let c = Math.max(0, col - 1); c <= Math.min(COLS - 1, col + 1); c += 1)
      out.push(idx(c, r));
  }
  return out;
}

function blast(candy: Candy, at: number): number[] {
  const col = colOf(at);
  const row = rowOf(at);
  if (candy.special === 'h') return Array.from({ length: COLS }, (_, c) => idx(c, row));
  if (candy.special === 'v') return Array.from({ length: ROWS }, (_, r) => idx(col, r));
  if (candy.special === 'wrap') return around(col, row);
  return [];
}

/** Grow a clear set by letting every special inside it fire, chaining until stable. */
function chain(
  board: Board,
  seed: Set<number>,
  protectedCells: Set<number>,
): { cleared: Set<number>; fired: number; fires: FireEvent[] } {
  const cleared = new Set(seed);
  const fires: FireEvent[] = [];
  const queue = [...seed];
  const done = new Set<number>();
  let fired = 0;
  while (queue.length > 0) {
    const at = queue.pop() as number;
    const candy = board[at];
    if (!candy || candy.special === 'none' || candy.special === 'bomb' || done.has(at)) continue;
    done.add(at);
    fired += 1;
    fires.push({ at, special: candy.special });
    for (const hit of blast(candy, at)) {
      if (protectedCells.has(hit) || cleared.has(hit)) continue;
      cleared.add(hit);
      queue.push(hit);
    }
  }
  return { cleared, fired, fires };
}

function score(cleared: number, created: number, fired: number, cascade: number): number {
  return (
    cleared * CONFIG.pointsPerCandy * cascade +
    created * CONFIG.specialCreateBonus +
    fired * CONFIG.specialFireBonus
  );
}

/** Resolve the matches currently on the board, or null when there are none. */
export function resolveMatches(
  board: Board,
  swapped: readonly [number, number] | null,
  cascade: number,
): ClearResult | null {
  const runs = findRuns(board);
  if (runs.length === 0) return null;
  const created = new Map<number, Candy>();
  const seed = new Set<number>();
  for (const group of groupRuns(runs)) {
    group.cells.forEach((c) => seed.add(c));
    const special = specialFor(group);
    if (!special) continue;
    const cells = [...group.cells];
    const at = swapped?.find((s) => group.cells.has(s)) ?? cells[Math.floor(cells.length / 2)];
    if (at !== undefined) created.set(at, special);
  }
  const keep = new Set(created.keys());
  const { cleared, fired, fires } = chain(board, seed, keep);
  keep.forEach((k) => cleared.delete(k));
  const list = [...cleared];
  return {
    cleared: list,
    created,
    fired,
    fires,
    points: score(list.length, created.size, fired, cascade),
  };
}

/** Swapping with a colour bomb wipes every candy of the other colour (or the board for two bombs). */
export function resolveBombSwap(
  board: Board,
  a: number,
  b: number,
  cascade: number,
): ClearResult | null {
  const ca = board[a];
  const cb = board[b];
  if (!ca || !cb) return null;
  const bombs = [a, b].filter((i) => board[i]?.special === 'bomb');
  if (bombs.length === 0) return null;
  const seed = new Set<number>(bombs);
  if (bombs.length === 2) {
    for (let i = 0; i < SIZE; i += 1) seed.add(i);
  } else {
    const other = bombs[0] === a ? cb : ca;
    for (let i = 0; i < SIZE; i += 1) if (board[i]?.kind === other.kind) seed.add(i);
  }
  const { cleared, fired, fires } = chain(board, seed, new Set());
  const bombFires: FireEvent[] = bombs.map((at) => ({ at, special: 'bomb' }));
  const list = [...cleared];
  return {
    cleared: list,
    created: new Map(),
    fired: fired + 1,
    fires: [...bombFires, ...fires],
    points: score(list.length, 0, fired + 1, cascade),
  };
}

/** Remove cleared cells, drop the rest, and refill from the top. `drops` is rows fallen per cell. */
export function applyClear(board: Board, result: ClearResult): Board {
  const next = [...board];
  result.cleared.forEach((i) => (next[i] = null));
  result.created.forEach((candy, i) => (next[i] = candy));
  return next;
}

export function collapse(
  board: Board,
  rng: Rng,
  kinds: number = CONFIG.kinds,
): { board: Board; drops: number[] } {
  const next: Board = new Array<Candy | null>(SIZE).fill(null);
  const drops: number[] = new Array<number>(SIZE).fill(0);
  for (let c = 0; c < COLS; c += 1) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r -= 1) {
      const candy = board[idx(c, r)];
      if (!candy) continue;
      next[idx(c, write)] = candy;
      drops[idx(c, write)] = write - r;
      write -= 1;
    }
    const fresh = write + 1;
    for (let r = 0; r <= write; r += 1) {
      next[idx(c, r)] = plain(rng.int(0, kinds - 1));
      drops[idx(c, r)] = fresh;
    }
  }
  return { board: next, drops };
}
