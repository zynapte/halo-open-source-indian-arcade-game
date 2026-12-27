import { CONFIG, type TetrominoType } from '../config';

export type Rotation = 0 | 1 | 2 | 3;

export interface Piece {
  type: TetrominoType;
  rotation: Rotation;
  x: number;
  y: number;
}

export interface Cell {
  x: number;
  y: number;
}

const BASE: Record<TetrominoType, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
};

export const PIECE_TYPES: readonly TetrominoType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

function rotateCW(matrix: number[][]): number[][] {
  const size = matrix.length;
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => matrix[size - 1 - col]?.[row] ?? 0),
  );
}

const cache = new Map<string, number[][]>();

/** Shape matrix of a piece in one of its four SRS rotation states (0 spawn, 1 right, 2 flip, 3 left). */
export function matrixFor(type: TetrominoType, rotation: Rotation): number[][] {
  const key = `${type}${rotation}`;
  const cached = cache.get(key);
  if (cached) return cached;
  let matrix = BASE[type];
  for (let turn = 0; turn < rotation; turn++) matrix = rotateCW(matrix);
  cache.set(key, matrix);
  return matrix;
}

/** Board coordinates of the four filled squares of a piece. */
export function cellsOf(piece: Piece): Cell[] {
  const cells: Cell[] = [];
  matrixFor(piece.type, piece.rotation).forEach((row, r) =>
    row.forEach((filled, c) => {
      if (filled) cells.push({ x: piece.x + c, y: piece.y + r });
    }),
  );
  return cells;
}

/** New piece centred at the top, inside the hidden rows so it drops into view. */
export function spawnPiece(type: TetrominoType): Piece {
  const size = BASE[type].length;
  return { type, rotation: 0, x: Math.floor((CONFIG.cols - size) / 2), y: type === 'I' ? 0 : 1 };
}

export const shifted = (piece: Piece, dx: number, dy: number): Piece => ({
  ...piece,
  x: piece.x + dx,
  y: piece.y + dy,
});
