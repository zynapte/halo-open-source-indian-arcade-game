import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';

const COLOURS = ['C', 'G', 'Y', 'R', 'P', 'B', 'O'] as const;

/** Share of each special cell at a level (from 0). Each stops growing so late walls stay playable. */
export function wallMix(level: number): { rows: number; gap: number; metal: number; hard: number } {
  return {
    rows: Math.min(8, 4 + Math.floor(level / 3)),
    gap: Math.max(0.05, 0.25 - level * 0.012),
    metal: Math.min(0.2, Math.max(0, level - 2) * 0.015),
    hard: Math.min(0.5, level * 0.04),
  };
}

function cell(rng: Rng, mix: ReturnType<typeof wallMix>, colour: string): string {
  const roll = rng.next();
  if (roll < mix.gap) return '.';
  if (roll < mix.gap + mix.metal) return 'X';
  if (roll < mix.gap + mix.metal + mix.hard) return 'H';
  if (rng.next() < 0.05) return 'E';
  return rng.next() < 0.08 ? 'Q' : colour;
}

/** Cells the ball can get to: from below the wall, through anything that is not metal. */
export function reachable(rows: readonly string[]): Set<string> {
  const seen = new Set<string>();
  const stack = [...(rows.at(-1) ?? '')].map((_, c) => [rows.length - 1, c] as const);
  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    const value = rows[r]?.[c];
    if (value === undefined || value === 'X' || seen.has(`${r},${c}`)) continue;
    seen.add(`${r},${c}`);
    stack.push([r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]);
  }
  return seen;
}

/** Turns metal back into brick until nothing breakable is sealed in. */
function unseal(rows: string[]): string[] {
  const open = reachable(rows);
  const sealed = rows.some((row, r) =>
    [...row].some((v, c) => v !== '.' && v !== 'X' && !open.has(`${r},${c}`)),
  );
  if (!sealed) return rows;
  // Lowest metal first: it is what stands between the ball and the rest.
  const r = rows.length - 1 - [...rows].reverse().findIndex((row) => row.includes('X'));
  rows[r] = rows[r]!.replace('X', 'H');
  return unseal(rows);
}

/** A random wall, mirrored left to right. */
export function buildWall(level: number, rng: Rng): string[] {
  const mix = wallMix(level);
  const half = CONFIG.grid.cols / 2;
  const rows = Array.from({ length: mix.rows }, (_, r) => {
    const colour = COLOURS[(r + level) % COLOURS.length]!;
    const left = Array.from({ length: half }, () => cell(rng, mix, colour));
    return [...left, ...[...left].reverse()].join('');
  });
  return unseal(rows);
}
