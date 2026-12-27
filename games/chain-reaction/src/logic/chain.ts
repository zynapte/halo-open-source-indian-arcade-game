import { Grid } from '@halo/game-utils';
import { linked } from './rules';
import type { Board, ChainResult, Fall, Orb, Pos, Wave } from './types';

const key = (pos: Pos): string => `${pos.x},${pos.y}`;

/** Orbs adjacent to `from` that are still on the board, not yet popped, and linked to it. */
function spread(board: Board, from: Pos, popped: Set<string>, target: number): Pos[] {
  const origin = board.get(from.x, from.y);
  if (!origin) return [];
  return board.neighbors4(from.x, from.y).filter((cell) => {
    const orb = board.get(cell.x, cell.y);
    return orb !== null && !popped.has(key(cell)) && linked(origin, orb, target);
  });
}

/** Pop the tapped orb, then wave by wave everything linked to the previous wave. */
export function popWaves(board: Board, start: Pos, target: number): Wave[] {
  const first = board.get(start.x, start.y);
  if (!first) return [];
  const popped = new Set<string>([key(start)]);
  const waves: Wave[] = [];
  let frontier: Pos[] = [start];
  while (frontier.length > 0) {
    const multiplier = waves.length + 1;
    waves.push({
      multiplier,
      pops: frontier.map((pos) => {
        const orb = board.get(pos.x, pos.y) as Orb;
        return { orb, pos, points: orb.value * multiplier };
      }),
    });
    frontier = nextFrontier(board, frontier, popped, target);
  }
  return waves;
}

function nextFrontier(board: Board, frontier: Pos[], popped: Set<string>, target: number): Pos[] {
  const next: Pos[] = [];
  for (const from of frontier) {
    for (const cell of spread(board, from, popped, target)) {
      popped.add(key(cell));
      next.push(cell);
    }
  }
  return next;
}

/** Let every orb fall straight down into the empty cells below it. */
export function applyGravity(board: Board): { board: Board; falls: Fall[] } {
  let next = new Grid<Orb>(board.width, board.height);
  const falls: Fall[] = [];
  board.cols().forEach((column, x) => {
    let landing = board.height - 1;
    for (let y = board.height - 1; y >= 0; y--) {
      const orb = column[y];
      if (!orb) continue;
      next = next.set(x, landing, orb);
      if (landing !== y) falls.push({ id: orb.id, x, fromY: y, toY: landing });
      landing--;
    }
  });
  return { board: next, falls };
}

/** Full result of tapping one orb: waves, score, and the board after gravity. */
export function resolveTap(board: Board, tap: Pos, target: number): ChainResult | null {
  const waves = popWaves(board, tap, target);
  if (waves.length === 0) return null;
  let remaining = board;
  for (const wave of waves)
    for (const pop of wave.pops) remaining = remaining.set(pop.pos.x, pop.pos.y, null);
  const settled = applyGravity(remaining);
  const popped = waves.reduce((sum, wave) => sum + wave.pops.length, 0);
  const points = waves.reduce(
    (sum, wave) => sum + wave.pops.reduce((s, pop) => s + pop.points, 0),
    0,
  );
  return { waves, board: settled.board, falls: settled.falls, points, popped };
}
