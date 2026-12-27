import { createRng } from '@halo/game-utils';
import { ALL_DIRECTIONS, DIR_DELTA, buildOccupancy, castArrowRay, cellKey, inBounds } from './grid';
import type { RoomTuple } from './campaign-specs';
import type { ArrowEntity, Cell, Direction, LevelDef } from './types';

type Rng = ReturnType<typeof createRng>;

const ATTEMPTS = 40;
const CLOSE_ENOUGH = 1;

interface Room {
  readonly rows: number;
  readonly cols: number;
  readonly bend: number;
  readonly rng: Rng;
  readonly arrows: ArrowEntity[];
  readonly occupied: Set<string>;
}

interface Candidate {
  readonly cells: Cell[];
  readonly dir: Direction;
  readonly score: number;
}

const step = (from: Cell, dir: Direction, by = 1): Cell => ({
  r: from.r + DIR_DELTA[dir].r * by,
  c: from.c + DIR_DELTA[dir].c * by,
});

const isOpen = (room: Room, cell: Cell, taken: ReadonlySet<string>): boolean =>
  inBounds(cell, room.rows, room.cols) && !taken.has(cellKey(cell));

/** The cells from the head to the wall, or null when an arrow already stands in the way. */
function exitRay(room: Room, head: Cell, dir: Direction): Cell[] | null {
  const ray: Cell[] = [];
  for (let at = step(head, dir); inBounds(at, room.rows, room.cols); at = step(at, dir)) {
    if (room.occupied.has(cellKey(at))) return null;
    ray.push(at);
  }
  return ray;
}

function nextCell(room: Room, path: readonly Cell[], taken: ReadonlySet<string>): Cell | null {
  const at = path[path.length - 1]!;
  const before = path[path.length - 2]!;
  const straight = { r: at.r * 2 - before.r, c: at.c * 2 - before.c };
  const open = ALL_DIRECTIONS.map((d) => step(at, d)).filter((c) => isOpen(room, c, taken));
  if (open.length === 0) return null;
  const keep = open.find((c) => c.r === straight.r && c.c === straight.c);
  if (keep && room.rng.next() >= room.bend) return keep;
  return room.rng.pick(open);
}

/** Tail to head. The cell behind the head is always straight, so the head lines up with its neck. */
function grow(room: Room, head: Cell, dir: Direction, length: number): Cell[] | null {
  const ray = exitRay(room, head, dir);
  const neck = step(head, dir, -1);
  if (!ray || !isOpen(room, head, room.occupied) || !isOpen(room, neck, room.occupied)) return null;
  const taken = new Set([...room.occupied, ...ray.map(cellKey), cellKey(head), cellKey(neck)]);
  const path = [head, neck];
  while (path.length < length) {
    const next = nextCell(room, path, taken);
    if (!next) break;
    taken.add(cellKey(next));
    path.push(next);
  }
  return path.reverse();
}

/** Ray cells of every arrow that can leave right now: covering them is what makes a room harder. */
function freeExits(room: Pick<Room, 'rows' | 'cols' | 'arrows'>): Set<string>[] {
  const occupancy = buildOccupancy(room.arrows);
  const { rows, cols } = room;
  return room.arrows
    .map((arrow) => castArrowRay({ arrow, occupancy, rows, cols }))
    .filter((ray) => !ray.blockedBy)
    .map((ray) => new Set(ray.rayCells.map(cellKey)));
}

/** How far from the walls a path lies. The middle is filled first: once ringed in, nothing new can leave it. */
const depthOf = (room: Room, cells: readonly Cell[]): number =>
  cells.reduce((sum, c) => sum + Math.min(c.r, c.c, room.rows - 1 - c.r, room.cols - 1 - c.c), 0) /
  cells.length;

function bestArrow(room: Room, maxLength: number): Candidate | null {
  const exits = freeExits(room);
  let best: Candidate | null = null;
  for (let i = 0; i < room.rows * room.cols * 4; i += 1) {
    const head = { r: Math.floor(i / 4 / room.cols), c: Math.floor(i / 4) % room.cols };
    const dir = ALL_DIRECTIONS[i % 4]!;
    const length = 2 + Math.floor(room.rng.next() * (maxLength - 1));
    const cells = grow(room, head, dir, length);
    if (!cells) continue;
    const blocked = exits.filter((exit) => cells.some((c) => exit.has(cellKey(c)))).length;
    const score = blocked * 8 + depthOf(room, cells) * 3 + cells.length * 0.5 + room.rng.next() * 4;
    if (!best || score > best.score) best = { cells, dir, score };
  }
  return best;
}

/** Cells a tail may grow into: empty, and not in the way out of this arrow or of any placed after it. */
function openForTail(room: Room, index: number): Set<string> {
  const { rows, cols, arrows } = room;
  const closed = new Set(room.occupied);
  for (const arrow of arrows.slice(index)) {
    const ray = castArrowRay({ arrow, occupancy: new Map(), rows, cols });
    ray.rayCells.forEach((c) => closed.add(cellKey(c)));
  }
  const open = new Set<string>();
  for (let r = 0; r < rows; r += 1)
    for (let c = 0; c < cols; c += 1)
      if (!closed.has(cellKey({ r, c }))) open.add(cellKey({ r, c }));
  return open;
}

function extendTail(room: Room, index: number): boolean {
  const arrow = room.arrows[index]!;
  const open = openForTail(room, index);
  const next = ALL_DIRECTIONS.map((d) => step(arrow.cells[0]!, d)).filter((c) =>
    open.has(cellKey(c)),
  );
  if (next.length === 0) return false;
  const cell = room.rng.pick(next);
  room.arrows[index] = { ...arrow, cells: [cell, ...arrow.cells] };
  room.occupied.add(cellKey(cell));
  return true;
}

/** Grows tails one cell at a time, turn by turn, until the wanted share of the board is covered. */
function thicken(room: Room, density: number): void {
  const wanted = Math.round(room.rows * room.cols * density);
  let grew = true;
  while (grew && room.occupied.size < wanted) {
    grew = false;
    for (let i = 0; i < room.arrows.length && room.occupied.size < wanted; i += 1)
      grew = extendTail(room, i) || grew;
  }
}

/** One attempt at a room: may come out with fewer arrows than asked for when it runs out of space. */
function attempt(spec: RoomTuple, seed: string): ArrowEntity[] {
  const [, rows, cols, count, maxLen, bend, density] = spec;
  const room: Room = { rows, cols, bend, rng: createRng(seed), arrows: [], occupied: new Set() };
  for (let i = 0; i < count; i += 1) {
    const spare = rows * cols * density - room.occupied.size;
    const share = Math.floor(spare / (count - i));
    const best = bestArrow(room, Math.max(2, Math.min(maxLen, share + 1)));
    if (!best) break;
    room.arrows.push({ id: `a-${i}`, cells: best.cells, dir: best.dir, colorIndex: i % 7 });
    best.cells.forEach((c) => room.occupied.add(cellKey(c)));
  }
  thicken(room, density);
  return room.arrows;
}

/** Rounds of removing every free arrow until the room is empty. */
export function depthOfRoom(rows: number, cols: number, all: readonly ArrowEntity[]): number {
  let arrows = all;
  let depth = 0;
  while (arrows.length > 0) {
    const occupancy = buildOccupancy(arrows);
    const blocked = arrows.filter(
      (arrow) => castArrowRay({ arrow, occupancy, rows, cols }).blockedBy,
    );
    if (blocked.length === arrows.length) break;
    arrows = blocked;
    depth += 1;
  }
  return depth;
}

/** How far an attempt is from the wanted room. Below 1 is good enough. */
function miss(spec: RoomTuple, arrows: ArrowEntity[], depth?: number): number {
  const [, rows, cols, count, , , density] = spec;
  const filled = arrows.reduce((sum, a) => sum + a.cells.length, 0) / (rows * cols);
  const short = (count - arrows.length) * 10 + Math.max(0, density - filled) * 20;
  if (depth === undefined) return short;
  return short + Math.max(0, Math.abs(depthOfRoom(rows, cols, arrows) - depth) - 0.5);
}

const seedFor = (seed: string, index: number): string => (index === 0 ? seed : `${seed}:${index}`);

/**
 * Builds a room backwards: each new arrow can leave past the ones already placed, so removing them in the
 * opposite order always clears it. Layouts are tried until one matches the level's difficulty.
 */
export function buildReverseLevel(
  roomNumber: number,
  spec: RoomTuple,
  seed: string,
  depth?: number,
): LevelDef {
  const [title, rows, cols] = spec;
  let best = attempt(spec, seed);
  let bestMiss = miss(spec, best, depth);
  for (let i = 1; i < ATTEMPTS && bestMiss >= CLOSE_ENOUGH; i += 1) {
    const next = attempt(spec, seedFor(seed, i));
    const score = miss(spec, next, depth);
    if (score < bestMiss) [best, bestMiss] = [next, score];
  }
  return { roomNumber, title, rows, cols, arrows: best };
}
