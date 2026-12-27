import type { Rng } from '@halo/game-sdk';
import { dirDelta } from './game';
import type { Direction, Point } from './types';

export const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

export const keyOf = (p: Point): string => `${p.x},${p.y}`;

export const shift = (p: Point, dir: Direction, by = 1): Point => {
  const d = dirDelta(dir);
  return { x: p.x + d.x * by, y: p.y + d.y * by };
};

/** Cells reachable on foot from `from`, each with the steps that get there. */
export function walks(
  from: Point,
  isFree: (p: Point) => boolean,
): Map<string, readonly Direction[]> {
  const paths = new Map<string, readonly Direction[]>([[keyOf(from), []]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i += 1) {
    const at = queue[i]!;
    for (const dir of DIRECTIONS) {
      const next = shift(at, dir);
      if (paths.has(keyOf(next)) || !isFree(next)) continue;
      paths.set(keyOf(next), [...paths.get(keyOf(at))!, dir]);
      queue.push(next);
    }
  }
  return paths;
}

/** The floor inside the outer wall, with a few pillars that never cut it in two. */
export function carveFloor(
  size: { width: number; height: number },
  pillars: number,
  rng: Rng,
): Set<string> {
  const cells: Point[] = [];
  for (let y = 1; y < size.height - 1; y += 1)
    for (let x = 1; x < size.width - 1; x += 1) cells.push({ x, y });
  const floor = new Set(cells.map(keyOf));
  let placed = 0;
  for (const cell of rng.shuffle([...cells])) {
    if (placed >= pillars) break;
    floor.delete(keyOf(cell));
    const start = cells.find((c) => floor.has(keyOf(c)))!;
    if (walks(start, (p) => floor.has(keyOf(p))).size === floor.size) placed += 1;
    else floor.add(keyOf(cell));
  }
  return floor;
}
