import { PALETTE } from '../config';
import { cellKey } from '../logic/grid';
import type { BoardLayout } from './layout';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

const CORNERS: readonly Rgb[] = [
  hexToRgb(PALETTE.dotColors[0] ?? '#CBAC55'), // Golden Amber
  hexToRgb(PALETTE.dotColors[1] ?? '#8F6FCC'), // Lavender Violet
  hexToRgb(PALETTE.dotColors[2] ?? '#57CB91'), // Mint Emerald
  hexToRgb(PALETTE.dotColors[3] ?? '#CB7D64'), // Coral Rose
];

function interpolateCornerColor(u: number, v: number): string {
  const c00 = CORNERS[0]!;
  const c10 = CORNERS[1]!;
  const c01 = CORNERS[2]!;
  const c11 = CORNERS[3]!;
  const invU = 1 - u;
  const invV = 1 - v;
  const r = Math.round(invU * invV * c00.r + u * invV * c10.r + invU * v * c01.r + u * v * c11.r);
  const g = Math.round(invU * invV * c00.g + u * invV * c10.g + invU * v * c01.g + u * v * c11.g);
  const b = Math.round(invU * invV * c00.b + u * invV * c10.b + invU * v * c01.b + u * v * c11.b);
  return `rgb(${r}, ${g}, ${b})`;
}

function drawSinglePeg(
  g: CanvasRenderingContext2D,
  pt: { x: number; y: number },
  radius: number,
  color: string,
): void {
  // Soft ambient dot shadow
  g.beginPath();
  g.arc(pt.x + 0.5, pt.y + 0.7, radius, 0, Math.PI * 2);
  g.fillStyle = 'rgba(0, 0, 0, 0.42)';
  g.fill();

  // Colored Dot Core
  g.beginPath();
  g.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();

  // Specular Reflection Highlight Bead
  g.beginPath();
  g.arc(pt.x - radius * 0.3, pt.y - radius * 0.3, radius * 0.38, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255, 255, 255, 0.55)';
  g.fill();
}

/**
 * Renders dots at the exact grid cell centers where arrow tracks and paths are placed.
 * Dots are shown for empty cells so the grid lattice is clear while arrows remain uncluttered.
 */
export function drawDotMatrixGrid(
  g: CanvasRenderingContext2D,
  board: BoardLayout,
  occupied: ReadonlyMap<string, string>,
): void {
  const radius = Math.max(1.8, Math.min(2.8, board.cellSize * 0.048));
  const maxC = Math.max(1, board.cols - 1);
  const maxR = Math.max(1, board.rows - 1);

  g.save();
  for (let r = 0; r < board.rows; r += 1) {
    const v = r / maxR;
    const cy = board.boardY + board.padding + (r + 0.5) * board.cellSize;
    for (let c = 0; c < board.cols; c += 1) {
      if (occupied.has(cellKey({ r, c }))) continue;
      const u = c / maxC;
      const cx = board.boardX + board.padding + (c + 0.5) * board.cellSize;
      const color = interpolateCornerColor(u, v);
      drawSinglePeg(g, { x: cx, y: cy }, radius, color);
    }
  }
  g.restore();
}
