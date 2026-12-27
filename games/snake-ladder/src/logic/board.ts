import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';

export interface Link {
  from: number;
  to: number;
}

export interface Board {
  ladders: Link[];
  snakes: Link[];
}

export const STANDARD: Board = {
  ladders: [
    { from: 1, to: 38 },
    { from: 4, to: 14 },
    { from: 9, to: 31 },
    { from: 21, to: 42 },
    { from: 28, to: 84 },
    { from: 36, to: 44 },
    { from: 51, to: 67 },
    { from: 71, to: 91 },
    { from: 80, to: 100 },
  ],
  snakes: [
    { from: 16, to: 6 },
    { from: 47, to: 26 },
    { from: 49, to: 11 },
    { from: 56, to: 53 },
    { from: 62, to: 19 },
    { from: 64, to: 60 },
    { from: 87, to: 24 },
    { from: 93, to: 73 },
    { from: 95, to: 75 },
    { from: 98, to: 78 },
  ],
};

/** Column (0 = left) and row (0 = bottom) of a square; rows alternate direction like a real board. */
export function cellOf(square: number): { col: number; row: number } {
  const index = Math.max(1, square) - 1;
  const row = Math.floor(index / CONFIG.size);
  const along = index % CONFIG.size;
  return { col: row % 2 === 0 ? along : CONFIG.size - 1 - along, row };
}

/** Where a landing on `square` ends up: the far end of a ladder, the tail of a snake, or the same square. */
export function resolve(
  board: Board,
  square: number,
): { final: number; via: 'ladder' | 'snake' | null } {
  const ladder = board.ladders.find((l) => l.from === square);
  if (ladder) return { final: ladder.to, via: 'ladder' };
  const snake = board.snakes.find((s) => s.from === square);
  return snake ? { final: snake.to, via: 'snake' } : { final: square, via: null };
}

export const isSnakeHead = (board: Board, square: number): boolean =>
  board.snakes.some((s) => s.from === square);

function tryBoard(rng: Rng): Board | null {
  const used = new Set<number>();
  const take = (n: number): boolean => (used.has(n) ? false : (used.add(n), true));
  const make = (count: number, up: boolean): Link[] => {
    const links: Link[] = [];
    for (let attempts = 0; links.length < count && attempts < 400; attempts++) {
      const jump = rng.int(CONFIG.minJump, CONFIG.maxJump);
      const start = up
        ? rng.int(2, CONFIG.last - jump - 1)
        : rng.int(CONFIG.minJump + 2, CONFIG.last - 1);
      const end = up ? start + jump : Math.max(2, start - jump);
      if (!used.has(start) && !used.has(end) && start !== end) {
        take(start);
        take(end);
        links.push({ from: start, to: end });
      }
    }
    return links.length === count ? links : [];
  };
  const ladders = make(CONFIG.dailyLadders, true);
  const snakes = make(CONFIG.dailySnakes, false);
  return ladders.length && snakes.length ? { ladders, snakes } : null;
}

/** A fresh board for the Daily mode: unique squares, every link at least `minJump` long, same for a given seed. */
export function generateBoard(rng: Rng): Board {
  for (let i = 0; i < 20; i++) {
    const board = tryBoard(rng.fork(`board-${i}`));
    if (board) return board;
  }
  return STANDARD;
}
