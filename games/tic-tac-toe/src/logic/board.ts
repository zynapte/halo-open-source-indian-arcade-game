import type { Cell, Player, WinLine } from './types';

const lineCache = new Map<string, WinLine[]>();

export function getWinningLines(size: number, winLength: number): WinLine[] {
  const cacheKey = `${size}:${winLength}`;
  const cached = lineCache.get(cacheKey);
  if (cached) return cached;

  const lines: WinLine[] = [
    ...getRowLines(size, winLength),
    ...getColLines(size, winLength),
    ...getDiagLines(size, winLength),
  ];

  lineCache.set(cacheKey, lines);
  return lines;
}

function getRowLines(size: number, winLength: number): WinLine[] {
  const lines: WinLine[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - winLength; c++) {
      const cells: number[] = [];
      for (let i = 0; i < winLength; i++) {
        cells.push(r * size + (c + i));
      }
      lines.push({
        cells,
        type: 'row',
        startIndex: cells[0]!,
        endIndex: cells[cells.length - 1]!,
      });
    }
  }
  return lines;
}

function getColLines(size: number, winLength: number): WinLine[] {
  const lines: WinLine[] = [];
  for (let c = 0; c < size; c++) {
    for (let r = 0; r <= size - winLength; r++) {
      const cells: number[] = [];
      for (let i = 0; i < winLength; i++) {
        cells.push((r + i) * size + c);
      }
      lines.push({
        cells,
        type: 'col',
        startIndex: cells[0]!,
        endIndex: cells[cells.length - 1]!,
      });
    }
  }
  return lines;
}

function getDiagLines(size: number, winLength: number): WinLine[] {
  const lines: WinLine[] = [];
  for (let r = 0; r <= size - winLength; r++) {
    for (let c = 0; c <= size - winLength; c++) {
      const cells: number[] = [];
      for (let i = 0; i < winLength; i++) {
        cells.push((r + i) * size + (c + i));
      }
      lines.push({
        cells,
        type: 'diag-main',
        startIndex: cells[0]!,
        endIndex: cells[cells.length - 1]!,
      });
    }
    for (let c = winLength - 1; c < size; c++) {
      const cells: number[] = [];
      for (let i = 0; i < winLength; i++) {
        cells.push((r + i) * size + (c - i));
      }
      lines.push({
        cells,
        type: 'diag-anti',
        startIndex: cells[0]!,
        endIndex: cells[cells.length - 1]!,
      });
    }
  }
  return lines;
}

export function createEmptyBoard(size: number): Cell[] {
  return Array<Cell>(size * size).fill(null);
}

export function checkWinner(
  board: Cell[],
  size: number,
  winLength: number,
): { winner: Player; line: WinLine } | null {
  const lines = getWinningLines(size, winLength);
  for (const line of lines) {
    const first = board[line.cells[0]!];
    if (first !== 'X' && first !== 'O') continue;
    const isWin = line.cells.slice(1).every((idx) => board[idx] === first);
    if (isWin) {
      return { winner: first, line };
    }
  }
  return null;
}

export function isBoardFull(board: Cell[]): boolean {
  return board.every((c) => c !== null);
}

export function availableMoves(board: Cell[]): number[] {
  const moves: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) moves.push(i);
  }
  return moves;
}
