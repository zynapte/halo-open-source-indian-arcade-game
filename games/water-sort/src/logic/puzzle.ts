import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import type { ColorId, LevelConfig, PourMove, TubeState } from './types';

export function isTubeCompleted(tube: TubeState): boolean {
  if (tube.segments.length !== tube.capacity) return false;
  const first = tube.segments[0];
  return tube.segments.every((color) => color === first);
}

export function isPuzzleSolved(tubes: readonly TubeState[]): boolean {
  return tubes.every((t) => t.segments.length === 0 || isTubeCompleted(t));
}

export function topColor(tube: TubeState): ColorId | null {
  if (tube.segments.length === 0) return null;
  return tube.segments[tube.segments.length - 1] ?? null;
}

export function consecutiveTopCount(tube: TubeState): number {
  if (tube.segments.length === 0) return 0;
  const top = tube.segments[tube.segments.length - 1];
  let count = 0;
  for (let i = tube.segments.length - 1; i >= 0; i--) {
    if (tube.segments[i] === top) count++;
    else break;
  }
  return count;
}

export function canPour(from: TubeState, to: TubeState): boolean {
  if (from.id === to.id) return false;
  if (from.segments.length === 0) return false;
  if (to.segments.length >= to.capacity) return false;
  if (isTubeCompleted(from)) return false;
  const destTop = topColor(to);
  if (destTop === null) return true;
  return destTop === topColor(from);
}

export function calculatePourCount(from: TubeState, to: TubeState): number {
  if (!canPour(from, to)) return 0;
  const availableSpace = to.capacity - to.segments.length;
  const matchingTop = consecutiveTopCount(from);
  return Math.min(matchingTop, availableSpace);
}

export function applyPour(
  tubes: readonly TubeState[],
  fromId: number,
  toId: number,
): { tubes: TubeState[]; move: PourMove } | null {
  const from = tubes.find((t) => t.id === fromId);
  const to = tubes.find((t) => t.id === toId);
  if (!from || !to) return null;
  const count = calculatePourCount(from, to);
  if (count <= 0) return null;

  const color = topColor(from)!;
  const newFromSegments = from.segments.slice(0, from.segments.length - count);
  const newToSegments = [...to.segments, ...Array<ColorId>(count).fill(color)];

  const updated = tubes.map((t) => {
    if (t.id === fromId) return { ...t, segments: newFromSegments };
    if (t.id === toId) return { ...t, segments: newToSegments };
    return t;
  });

  return {
    tubes: updated,
    move: { from: fromId, to: toId, color, count },
  };
}

export function generateSolvedTubes(colorCount: number, emptyTubes = 2): TubeState[] {
  const tubes: TubeState[] = [];
  let id = 0;
  for (let c = 0; c < colorCount; c++) {
    tubes.push({
      id: id++,
      capacity: CONFIG.tubeCapacity,
      segments: Array<ColorId>(CONFIG.tubeCapacity).fill(c),
    });
  }
  for (let e = 0; e < emptyTubes; e++) {
    tubes.push({
      id: id++,
      capacity: CONFIG.tubeCapacity,
      segments: [],
    });
  }
  return tubes;
}

/** A reverse pour: `count` segments lifted off `from` and put on `to`. */
interface Unpour {
  from: number;
  to: number;
  count: number;
}

/**
 * Every move that one forward pour exactly undoes: what is left on `from` must accept the colour back, and `to`
 * must not already show it, or the pour back would carry more than was moved.
 */
function unpours(tubes: readonly TubeState[]): Unpour[] {
  return tubes.flatMap((from, f) => {
    const run = consecutiveTopCount(from);
    const most = run === from.segments.length ? run : run - 1;
    return tubes.flatMap((to, t) => {
      if (f === t || topColor(to) === topColor(from)) return [];
      const room = to.capacity - to.segments.length;
      return (
        Array.from({ length: Math.min(most, room) }, (_, i) => ({ from: f, to: t, count: i + 1 }))
          // Moving a whole tube into an empty one changes nothing.
          .filter((m) => !(m.count === from.segments.length && to.segments.length === 0))
      );
    });
  });
}

function unpour(tubes: readonly TubeState[], move: Unpour): TubeState[] {
  const lifted = tubes[move.from]!.segments.slice(-move.count);
  return tubes.map((tube, i) => {
    if (i === move.from) return { ...tube, segments: tube.segments.slice(0, -move.count) };
    if (i === move.to) return { ...tube, segments: [...tube.segments, ...lifted] };
    return tube;
  });
}

/** How jumbled a position is: the number of places where one colour sits on another. */
export function mixedness(tubes: readonly TubeState[]): number {
  return tubes.reduce(
    (sum, t) => sum + t.segments.filter((c, i) => i > 0 && c !== t.segments[i - 1]).length,
    0,
  );
}

/**
 * Scrambles a solved puzzle by undoing pours, so it can always be solved, and keeps the most jumbled
 * position met on the way.
 */
export function generatePuzzle(config: LevelConfig, rng: Rng): TubeState[] {
  let tubes = generateSolvedTubes(config.colors, config.emptyTubes);
  let best = tubes;
  let bestScore = -1;
  for (let step = 0; step < config.shuffleSteps * 4; step++) {
    const moves = unpours(tubes);
    if (moves.length === 0) break;
    tubes = unpour(tubes, moves[Math.floor(rng.next() * moves.length)]!);
    const score = mixedness(tubes);
    if (score > bestScore && !isPuzzleSolved(tubes)) [best, bestScore] = [tubes, score];
  }
  return best.map((t) => ({ ...t, segments: [...t.segments] }));
}
