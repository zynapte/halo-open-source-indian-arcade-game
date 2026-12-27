import { CONFIG } from '../config';
import type { Goal } from './types';
import type { Rng } from '@halo/game-sdk';

export interface LevelSpec {
  level: number;
  moves: number;
  kinds: number;
  goals: Goal[];
  /** Board indices that start with jelly. */
  jelly: number[];
}

const { cols: COLS, rows: ROWS } = CONFIG;
const idx = (c: number, r: number): number => r * COLS + c;

type Shape = () => number[];

const cells = (test: (c: number, r: number) => boolean): number[] => {
  const out: number[] = [];
  for (let r = 0; r < ROWS; r += 1)
    for (let c = 0; c < COLS; c += 1) if (test(c, r)) out.push(idx(c, r));
  return out;
};

/** Jelly layouts, from easy to demanding. */
const SHAPES: readonly Shape[] = [
  () => cells((_, r) => r >= ROWS - 2),
  () => cells((c, r) => c >= 2 && c < COLS - 2 && r >= 2 && r < ROWS - 2),
  () => cells((c, r) => (c + r) % 2 === 0 && r >= 2),
  () => cells((c, r) => c === 0 || r === 0 || c === COLS - 1 || r === ROWS - 1),
  () => cells((c, r) => c === 3 || c === 4 || r === 3 || r === 4),
  () => cells((c, r) => r >= 1 && (c < 2 || c >= COLS - 2 || r >= ROWS - 2)),
];

interface Template {
  collect: boolean;
  jelly: boolean;
  score: boolean;
}

/** Goal mixes, cycled by level: one idea at a time first, then combinations. */
const CYCLE: readonly Template[] = [
  { collect: false, jelly: false, score: true },
  { collect: true, jelly: false, score: false },
  { collect: false, jelly: true, score: false },
  { collect: true, jelly: false, score: true },
  { collect: false, jelly: true, score: true },
  { collect: true, jelly: true, score: false },
];

const kindsFor = (level: number): number => (level <= 3 ? 4 : level <= 9 ? 5 : CONFIG.kinds);
const movesFor = (level: number): number => Math.max(22, 30 - Math.floor((level - 1) / 3));
/** Points asked per move stop growing at level 26, so late levels stay winnable. */
const scoreFor = (level: number, moves: number): number =>
  Math.round((moves * (42 + Math.min(level - 1, 14) * 3)) / 50) * 50;
const collectFor = (level: number): number => Math.min(28, 14 + (level - 1));

/** The first levels teach one goal at a time, in a fixed order. */
const TAUGHT = 4;

/** Goal mix for a level: random once taught, and always two goals from level 10. */
function mixFor(n: number, rng?: Rng): Template {
  const taught = CYCLE[(n - 1) % CYCLE.length] as Template;
  if (!rng || n <= TAUGHT) return taught;
  return rng.pick(n < 10 ? CYCLE : CYCLE.slice(3));
}

/** Jelly layout: harder shapes join as levels rise, and the pick is among the hardest three unlocked. */
function shapeFor(n: number, rng?: Rng): Shape {
  if (!rng || n <= TAUGHT) return SHAPES[Math.floor((n - 1) / 3) % SHAPES.length] as Shape;
  const unlocked = SHAPES.slice(0, 1 + Math.floor(n / 3));
  return rng.pick(unlocked.slice(-3));
}

/** The plan for a level: its difficulty comes from the number, its goals from `rng`. */
export function levelSpec(level: number, rng?: Rng): LevelSpec {
  const n = Math.max(1, Math.floor(level));
  const moves = movesFor(n);
  const kinds = kindsFor(n);
  const mix = mixFor(n, rng);
  const jelly = mix.jelly ? shapeFor(n, rng)() : [];
  const goals: Goal[] = [];
  if (mix.collect) {
    const kind = rng ? rng.int(0, kinds - 1) : (n * 3) % kinds;
    goals.push({ type: 'collect', kind, target: collectFor(n), got: 0 });
  }
  if (mix.jelly) goals.push({ type: 'jelly', target: jelly.length, got: 0 });
  if (mix.score) goals.push({ type: 'score', target: scoreFor(n, moves) });
  return { level: n, moves, kinds, goals, jelly };
}
