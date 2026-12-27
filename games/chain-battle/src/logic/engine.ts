import { CONFIG } from '../config';
import { capacityOf, cloneCells, neighbours, tally, type Cell, type Size } from './board';

export interface Step {
  /** Cells that exploded in this wave. */
  exploding: number[];
  /** Board once the wave has landed. */
  cells: Cell[];
}

export interface Outcome {
  cells: Cell[];
  steps: Step[];
  explosions: number;
  /** Enemy orbs converted to the mover's colour. */
  captured: number;
  /** Seats that lost their last orb during this move. */
  knockedOut: number[];
  winner: number | null;
}

export interface Seats {
  moved: readonly boolean[];
  eliminated: readonly boolean[];
}

function unstable(cells: readonly Cell[], size: Size): number[] {
  const out: number[] = [];
  cells.forEach((c, i) => {
    if (c.count >= capacityOf(size, i)) out.push(i);
  });
  return out;
}

/** One simultaneous wave: every unstable cell sheds `capacity` orbs, one into each neighbour. */
function explodeWave(cells: Cell[], size: Size, seat: number, burst: number[]): number {
  let captured = 0;
  for (const i of burst) {
    const cell = cells[i] as Cell;
    cell.count -= capacityOf(size, i);
    if (cell.count === 0) cell.owner = -1;
  }
  for (const i of burst) {
    for (const n of neighbours(size, i)) {
      const target = cells[n] as Cell;
      if (target.owner !== seat && target.owner !== -1) captured += target.count;
      target.owner = seat;
      target.count += 1;
    }
  }
  return captured;
}

/** Seats that have taken a turn, are not out yet, and now own nothing. */
function newlyOut(cells: readonly Cell[], seats: Seats, already: number[]): number[] {
  const out: number[] = [];
  seats.moved.forEach((moved, seat) => {
    const gone = seats.eliminated[seat] || already.includes(seat);
    if (moved && !gone && tally(cells, seat).cells === 0) out.push(seat);
  });
  return out;
}

const survivors = (seats: Seats, out: number[]): number[] =>
  seats.eliminated.flatMap((gone, seat) => (gone || out.includes(seat) ? [] : [seat]));

/**
 * Drop one orb for `seat` into `index` and run every resulting explosion until the board is stable
 * (or a single player is left). Deterministic: waves are processed in index order.
 */
export function resolve(
  start: readonly Cell[],
  size: Size,
  move: { seat: number; index: number },
  seats: Seats,
): Outcome {
  const cells = cloneCells(start);
  const cell = cells[move.index] as Cell;
  cell.owner = move.seat;
  cell.count += 1;
  const result: Outcome = {
    cells,
    steps: [],
    explosions: 0,
    captured: 0,
    knockedOut: [],
    winner: null,
  };
  for (let wave = 0; wave < CONFIG.maxWaves; wave++) {
    const burst = unstable(cells, size);
    if (burst.length === 0) break;
    result.captured += explodeWave(cells, size, move.seat, burst);
    result.explosions += burst.length;
    result.steps.push({ exploding: burst, cells: cloneCells(cells) });
    result.knockedOut.push(...newlyOut(cells, seats, result.knockedOut));
    const alive = survivors(seats, result.knockedOut);
    if (alive.length === 1) break;
  }
  result.knockedOut.push(...newlyOut(cells, seats, result.knockedOut));
  const alive = survivors(seats, result.knockedOut);
  result.winner = alive.length === 1 ? (alive[0] ?? null) : null;
  return result;
}
