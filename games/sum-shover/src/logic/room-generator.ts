import type { Rng } from '@halo/game-sdk';
import { createRng } from '@halo/game-utils';
import { findEquations } from './equations';
import { carveFloor, DIRECTIONS, keyOf, shift, walks } from './room-grid';
import { roomSpec, type RoomSpec } from './room-spec';
import type { BlockEntity, BlockValue, Direction, LevelDefinition, Point } from './types';

interface Pull {
  block: BlockEntity;
  dir: Direction;
  /** Where the player stands after pulling: where the push is made from. */
  stand: Point;
  /** Walk from that push's end back to where the player was before the pull. */
  back: Direction[];
}

interface Draft {
  floor: Set<string>;
  goal: Point;
  player: Point;
  blocks: BlockEntity[];
  /** Forward solution, built from the end. */
  solution: Direction[];
  expressions: string[];
  pushes: number;
}

export interface Room {
  level: LevelDefinition;
  /** A way to clear the room from its start. */
  solution: Direction[];
  pushes: number;
}

const blockAt = (d: Draft, p: Point): BlockEntity | undefined =>
  d.blocks.find((b) => b.x === p.x && b.y === p.y);

const isFree = (d: Draft, p: Point): boolean => d.floor.has(keyOf(p)) && !blockAt(d, p);

const equationCount = (d: Draft, width: number, height: number): number =>
  findEquations(d.blocks, width, height).length;

/** Every way to take back one push: the block returns a tile and the player steps behind it. */
function pullsFrom(d: Draft): Pull[] {
  const reach = walks(d.player, (p) => isFree(d, p));
  return d.blocks.flatMap((block) =>
    DIRECTIONS.flatMap((dir) => {
      const before = shift(block, dir, -1);
      const stand = shift(block, dir, -2);
      const path = reach.get(keyOf(before));
      const onGoal = keyOf(before) === keyOf(d.goal);
      if (!path || onGoal || !isFree(d, stand)) return [];
      // Forwards, the player walks from `before` back to where this pull started.
      const back = [...path].reverse().map(opposite);
      return [{ block, dir, stand, back }];
    }),
  );
}

const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};
const opposite = (dir: Direction): Direction => OPPOSITE[dir];

function applyPull(d: Draft, pull: Pull): Draft {
  const moved = shift(pull.block, pull.dir, -1);
  return {
    ...d,
    player: pull.stand,
    blocks: d.blocks.map((b) => (b === pull.block ? { ...b, ...moved } : b)),
    solution: [pull.dir, ...pull.back, ...d.solution],
    pushes: d.pushes + 1,
  };
}

/** Takes back `count` pushes, favouring the newest equation and moves that spread blocks out. */
function scatter(start: Draft, spec: RoomSpec, rng: Rng): Draft | null {
  let draft = start;
  const fresh = new Set(start.blocks.slice(-5).map((b) => b.id));
  const home = new Map(start.blocks.map((b) => [b.id, { x: b.x, y: b.y }]));
  for (let i = 0; i < spec.pushes; i += 1) {
    const options = pullsFrom(draft)
      .map((pull) => ({ next: applyPull(draft, pull), pull }))
      .filter((o) => equationCount(o.next, spec.width, spec.height) === 0)
      .map((o) => {
        const from = home.get(o.pull.block.id)!;
        const to = shift(o.pull.block, o.pull.dir, -1);
        const gain = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
        return {
          next: o.next,
          weight: gain + (fresh.has(o.pull.block.id) ? 3 : 0) + rng.next() * 3,
        };
      });
    if (options.length === 0) return null;
    draft = options.reduce((a, b) => (b.weight > a.weight ? b : a)).next;
  }
  return draft;
}

function randomEquation(ops: readonly string[], rng: Rng): string[] {
  for (;;) {
    const op = rng.pick(ops);
    const a = rng.int(1, 9);
    const b = rng.int(1, 9);
    const c = { '+': a + b, '-': a - b, '×': a * b, '÷': a / b }[op] ?? -1;
    if (Number.isInteger(c) && c >= 0 && c <= 9) return [String(a), op, String(b), '=', String(c)];
  }
}

/** Lays one finished equation on empty floor, as it looks just after the push that completes it. */
function placeEquation(d: Draft, spec: RoomSpec, rng: Rng): Draft | null {
  const values = randomEquation(spec.ops, rng);
  const starts = [...d.floor].map((k) => k.split(',').map(Number) as [number, number]);
  for (const [x, y] of rng.shuffle(starts)) {
    const cells = values.map((_, i) => ({ x: x + i, y }));
    const busy = (p: Point): boolean =>
      !isFree(d, p) || keyOf(p) === keyOf(d.player) || keyOf(p) === keyOf(d.goal);
    if (cells.some(busy)) continue;
    const added = values.map((value, i) => ({
      id: `b_${d.expressions.length}_${i}`,
      kind: i % 2 === 0 ? ('digit' as const) : ('operator' as const),
      value: value as BlockValue,
      ...cells[i]!,
    }));
    const next = { ...d, blocks: [...d.blocks, ...added] };
    if (equationCount(next, spec.width, spec.height) !== 1) continue;
    return { ...next, expressions: [values.join(' '), ...d.expressions] };
  }
  return null;
}

function draftRoom(spec: RoomSpec, rng: Rng): Draft | null {
  const floor = carveFloor(spec, spec.pillars, rng);
  const [x, y] = rng
    .pick([...floor])
    .split(',')
    .map(Number) as [number, number];
  const goal = { x, y };
  let draft: Draft | null = {
    floor,
    goal,
    player: goal,
    blocks: [],
    solution: [],
    expressions: [],
    pushes: 0,
  };
  for (let i = 0; i < spec.equations && draft; i += 1) {
    const placed: Draft | null = placeEquation(draft, spec, rng);
    draft = placed && scatter(placed, spec, rng);
  }
  return draft && keyOf(draft.player) !== keyOf(draft.goal) ? draft : null;
}

const MAP_CHARS: Record<string, string> = { '×': 'x', '÷': '/' };

function toMap(d: Draft, spec: RoomSpec): string[] {
  return Array.from({ length: spec.height }, (_, y) =>
    Array.from({ length: spec.width }, (_, x) => {
      const p = { x, y };
      if (keyOf(p) === keyOf(d.player)) return 'B';
      if (keyOf(p) === keyOf(d.goal)) return 'G';
      const block = blockAt(d, p);
      if (block) return MAP_CHARS[block.value] ?? block.value;
      return d.floor.has(keyOf(p)) ? '.' : '#';
    }).join(''),
  );
}

/** Walk from where the last push ends to the chest. */
function toGoal(draft: Draft): Direction[] {
  const end = draft.solution.reduce((at, dir) => shift(at, dir), draft.player);
  // Every step, push or walk, moves the player one tile, and no blocks remain at the end.
  return [...(walks(end, (p) => draft.floor.has(keyOf(p))).get(keyOf(draft.goal)) ?? [])];
}

/** A new room for `level`, solvable because it was made by undoing a solution. */
export function buildRoom(level: number, seed: string): Room {
  const spec = roomSpec(level);
  const rng = createRng(`${seed}:room-${level}`);
  let draft: Draft | null = null;
  // Dense rooms can dead-end; ease the push count rather than fail.
  for (let attempt = 0; !draft; attempt += 1) {
    const pushes = Math.max(1, spec.pushes - Math.floor(attempt / 40));
    draft = draftRoom({ ...spec, pushes }, rng);
  }
  const solution = [...draft.solution, ...toGoal(draft)];
  return {
    solution,
    pushes: draft.pushes,
    level: {
      id: `room-${level}`,
      number: level,
      title: `Vault ${level}`,
      tier: spec.tier,
      par: solution.length,
      requiredEquations: draft.expressions.length,
      hint: `Push the blocks into ${draft.expressions.join(' and ')}, then reach the chest.`,
      map: toMap(draft, spec),
    },
  };
}
