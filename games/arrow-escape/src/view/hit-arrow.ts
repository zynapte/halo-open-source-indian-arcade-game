import type { Point } from '@halo/game-utils';
import type { ArrowEntity, Cell } from '../logic/types';
import { hitTestCell, type BoardLayout } from './layout';
import { cellToPixel } from './spline';

function distToSegment(p: Point, a: Point, b: Point): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

export function findTappedArrowCell(
  at: Point,
  arrows: readonly ArrowEntity[],
  board: BoardLayout,
): Cell | null {
  const exact = hitTestCell(at, board);
  if (exact) {
    for (const arrow of arrows) {
      if (arrow.cells.some((c) => c.r === exact.r && c.c === exact.c)) {
        return exact;
      }
    }
  }
  let bestCell: Cell | null = null;
  let bestDist = board.cellSize * 0.62;
  for (const arrow of arrows) {
    for (let i = 0; i < arrow.cells.length; i += 1) {
      const cA = arrow.cells[i];
      if (!cA) continue;
      const pA = cellToPixel(cA, board);
      const cB = arrow.cells[i + 1];
      const d = cB
        ? distToSegment(at, pA, cellToPixel(cB, board))
        : Math.hypot(at.x - pA.x, at.y - pA.y);
      if (d < bestDist) {
        bestDist = d;
        bestCell = cA;
      }
    }
  }
  return bestCell;
}
