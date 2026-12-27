import type { Point } from '@halo/game-utils';
import { DIR_DELTA } from '../logic/grid';
import type { Cell, Direction } from '../logic/types';
import type { BoardLayout } from './layout';

export interface SampledTrack {
  readonly points: readonly Point[];
  readonly cumLen: readonly number[];
  readonly bodyLen: number;
  readonly totalLen: number;
}

export interface SlicedPath {
  readonly points: readonly Point[];
  readonly tipAngle: number;
}

const DIR_ANGLE: Readonly<Record<Direction, number>> = {
  right: 0,
  down: Math.PI / 2,
  left: Math.PI,
  up: -Math.PI / 2,
};

/** How far a bend rounds off, in cells, and how many segments draw it. */
const CORNER_RADIUS = 0.45;
const CORNER_STEPS = 14;
/** The bend where an escaping arrow turns out of its head cell. Kept tighter so the head barely shifts. */
const EXIT_RADIUS = 0.1;
/** Straight run past a bend, in cells, so the head shows the shaft arriving from behind it. */
const HEAD_LEAD = 0.02;

export function cellToPixel(cell: Cell, board: BoardLayout, ox = 0, oy = 0): Point {
  return {
    x: board.boardX + board.padding + (cell.c + 0.5) * board.cellSize + ox,
    y: board.boardY + board.padding + (cell.r + 0.5) * board.cellSize + oy,
  };
}

function appendCornerSamples(
  out: Point[],
  tri: readonly [Point, Point, Point],
  maxCorner: number,
): void {
  const [prev, curr, next] = tri;
  const dxIn = curr.x - prev.x;
  const dyIn = curr.y - prev.y;
  const dxOut = next.x - curr.x;
  const dyOut = next.y - curr.y;
  const lenIn = Math.hypot(dxIn, dyIn) || 1;
  const lenOut = Math.hypot(dxOut, dyOut) || 1;
  const r = Math.min(maxCorner, lenIn * 0.48, lenOut * 0.48);
  const entry = { x: curr.x - (dxIn / lenIn) * r, y: curr.y - (dyIn / lenIn) * r };
  const exit = { x: curr.x + (dxOut / lenOut) * r, y: curr.y + (dyOut / lenOut) * r };
  out.push(entry);
  for (let s = 1; s <= CORNER_STEPS; s += 1) {
    const t = s / CORNER_STEPS;
    const inv = 1 - t;
    out.push({
      x: inv * inv * entry.x + 2 * inv * t * curr.x + t * t * exit.x,
      y: inv * inv * entry.y + 2 * inv * t * curr.y + t * t * exit.y,
    });
  }
}

function computeCumulativeLengths(samples: readonly Point[]): {
  cumLen: number[];
  totalLen: number;
} {
  const cumLen: number[] = [0];
  let acc = 0;
  for (let i = 1; i < samples.length; i += 1) {
    const a = samples[i - 1];
    const b = samples[i];
    if (a && b) acc += Math.hypot(b.x - a.x, b.y - a.y);
    cumLen.push(acc);
  }
  return { cumLen, totalLen: acc };
}

function buildSamplePoints(
  pts: readonly Point[],
  dir: Direction,
  cellSize: number,
  exitDist: number,
): Point[] {
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  const d = DIR_DELTA[dir];
  if (pts.length === 1) {
    return [
      { x: first.x - d.c * cellSize * 0.25, y: first.y - d.r * cellSize * 0.25 },
      last,
      { x: last.x + d.c * exitDist, y: last.y + d.r * exitDist },
    ];
  }
  const samples: Point[] = [first];
  for (let i = 1; i < pts.length - 1; i += 1) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    if (prev && curr && next)
      appendCornerSamples(samples, [prev, curr, next], cellSize * CORNER_RADIUS);
  }
  const end = { x: last.x + d.c * exitDist, y: last.y + d.r * exitDist };
  appendCornerSamples(samples, [pts[pts.length - 2]!, last, end], cellSize * EXIT_RADIUS);
  samples.push(end);
  return samples;
}

/** True when the last stretch of the body points another way than the head. */
function turnsIntoHead(cells: readonly Cell[], dir: Direction): boolean {
  const last = cells[cells.length - 1];
  const prev = cells[cells.length - 2];
  if (!last || !prev) return false;
  const d = DIR_DELTA[dir];
  return last.r - prev.r !== d.r || last.c - prev.c !== d.c;
}

export function sampleArrowTrack(
  cells: readonly Cell[],
  dir: Direction,
  board: BoardLayout,
  exitDist: number,
): SampledTrack {
  const pts = cells.map((c) => cellToPixel(c, board));
  if (pts.length === 0) return { points: [], cumLen: [0], bodyLen: 0, totalLen: 0 };
  const samples = buildSamplePoints(pts, dir, board.cellSize, exitDist);
  // The body ends where the exit bend ends, so the shaft already points along `dir` under the head.
  const bodyEndIdx = samples.length - 2;
  const { cumLen, totalLen } = computeCumulativeLengths(samples);
  // A one-cell arrow has no bend: trimming it would leave nothing to draw on the way out.
  const reach = turnsIntoHead(cells, dir) ? HEAD_LEAD : -EXIT_RADIUS;
  const lead = cells.length > 1 ? board.cellSize * reach : 0;
  const bodyLen = (cumLen[bodyEndIdx] ?? totalLen) + lead;
  return { points: samples, cumLen, bodyLen, totalLen };
}

function interpolateAtArc(
  track: SampledTrack,
  target: number,
): { readonly pt: Point; readonly idx: number } {
  const clamped = Math.max(0, Math.min(track.totalLen, target));
  for (let i = 1; i < track.cumLen.length; i += 1) {
    const l0 = track.cumLen[i - 1] ?? 0;
    const l1 = track.cumLen[i] ?? 0;
    if (clamped <= l1 || i === track.cumLen.length - 1) {
      const span = l1 - l0 || 1;
      const t = Math.max(0, Math.min(1, (clamped - l0) / span));
      const a = track.points[i - 1] ?? { x: 0, y: 0 };
      const b = track.points[i] ?? a;
      return { pt: { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, idx: i };
    }
  }
  const fallback = track.points[0] ?? { x: 0, y: 0 };
  return { pt: fallback, idx: 0 };
}

export function sliceTrackWindow(
  track: SampledTrack,
  sStart: number,
  sEnd: number,
  fallbackDir: Direction,
): SlicedPath {
  const startHit = interpolateAtArc(track, sStart);
  const endHit = interpolateAtArc(track, sEnd);
  const pts: Point[] = [startHit.pt];
  for (let i = startHit.idx; i < endHit.idx; i += 1) {
    const mid = track.points[i];
    if (mid) {
      pts.push(mid);
    }
  }
  pts.push(endHit.pt);
  const tail = pts[pts.length - 2];
  const tip = pts[pts.length - 1];
  const tipAngle =
    tail && tip && Math.hypot(tip.x - tail.x, tip.y - tail.y) > 0.5
      ? Math.atan2(tip.y - tail.y, tip.x - tail.x)
      : DIR_ANGLE[fallbackDir];
  return { points: pts, tipAngle };
}
