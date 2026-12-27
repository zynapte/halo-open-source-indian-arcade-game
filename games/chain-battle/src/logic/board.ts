export interface Cell {
  /** Player seat that owns the cell, or -1 when empty. */
  owner: number;
  count: number;
}

export interface Size {
  cols: number;
  rows: number;
}

export const emptyCells = (size: Size): Cell[] =>
  Array.from({ length: size.cols * size.rows }, () => ({ owner: -1, count: 0 }));

export const cloneCells = (cells: readonly Cell[]): Cell[] => cells.map((c) => ({ ...c }));

/** Orthogonal neighbours only: the classic rules ignore diagonals. */
export function neighbours(size: Size, index: number): number[] {
  const x = index % size.cols;
  const y = Math.floor(index / size.cols);
  const out: number[] = [];
  if (x > 0) out.push(index - 1);
  if (x < size.cols - 1) out.push(index + 1);
  if (y > 0) out.push(index - size.cols);
  if (y < size.rows - 1) out.push(index + size.cols);
  return out;
}

/** Orbs a cell can hold before it explodes: corner 2, edge 3, interior 4. */
export const capacityOf = (size: Size, index: number): number => neighbours(size, index).length;

export function tally(cells: readonly Cell[], seat: number): { cells: number; orbs: number } {
  let owned = 0;
  let orbs = 0;
  for (const c of cells) {
    if (c.owner !== seat) continue;
    owned++;
    orbs += c.count;
  }
  return { cells: owned, orbs };
}
