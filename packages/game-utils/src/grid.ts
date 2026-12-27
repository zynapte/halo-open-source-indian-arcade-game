export class Grid<T> {
  readonly width: number;
  readonly height: number;
  private readonly cells: readonly (T | null)[];

  constructor(width: number, height: number, initialCells?: readonly (T | null)[]) {
    this.width = width;
    this.height = height;
    if (initialCells && initialCells.length === width * height) {
      this.cells = Object.freeze([...initialCells]);
    } else {
      this.cells = Object.freeze(new Array(width * height).fill(null));
    }
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  get(x: number, y: number): T | null {
    if (!this.inBounds(x, y)) return null;
    return this.cells[y * this.width + x] ?? null;
  }

  set(x: number, y: number, value: T | null): Grid<T> {
    if (!this.inBounds(x, y)) {
      throw new Error(`Coordinates (${x}, ${y}) out of grid bounds (${this.width}x${this.height})`);
    }
    const next = [...this.cells];
    next[y * this.width + x] = value;
    return new Grid<T>(this.width, this.height, next);
  }

  map<U>(fn: (cell: T | null, x: number, y: number) => U | null): Grid<U> {
    const next: (U | null)[] = new Array(this.width * this.height);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const idx = y * this.width + x;
        next[idx] = fn(this.cells[idx] ?? null, x, y);
      }
    }
    return new Grid<U>(this.width, this.height, next);
  }

  /** In-bounds orthogonal neighbours (up, down, left, right) of a cell. */
  neighbors4(x: number, y: number): { x: number; y: number }[] {
    return [
      { x, y: y - 1 },
      { x, y: y + 1 },
      { x: x - 1, y },
      { x: x + 1, y },
    ].filter((cell) => this.inBounds(cell.x, cell.y));
  }

  /** Every non-empty cell with its coordinates, row by row. */
  entries(): { x: number; y: number; value: T }[] {
    const found: { x: number; y: number; value: T }[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const value = this.cells[y * this.width + x];
        if (value !== null && value !== undefined) found.push({ x, y, value });
      }
    }
    return found;
  }

  rows(): readonly (readonly (T | null)[])[] {
    const result: (readonly (T | null)[])[] = [];
    for (let y = 0; y < this.height; y++) {
      const start = y * this.width;
      result.push(this.cells.slice(start, start + this.width));
    }
    return result;
  }

  cols(): readonly (readonly (T | null)[])[] {
    const result: (readonly (T | null)[])[] = [];
    for (let x = 0; x < this.width; x++) {
      const col: (T | null)[] = [];
      for (let y = 0; y < this.height; y++) {
        col.push(this.cells[y * this.width + x] ?? null);
      }
      result.push(col);
    }
    return result;
  }
}
