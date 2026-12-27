import type { ArrowEntity, BoardState, Cell, Direction, StepOutcome } from './types';

export const DIR_DELTA: Readonly<Record<Direction, Cell>> = {
  up: { r: -1, c: 0 },
  down: { r: 1, c: 0 },
  left: { r: 0, c: -1 },
  right: { r: 0, c: 1 },
};

export const ALL_DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

export function cellKey(cell: Cell): string {
  return `${cell.r},${cell.c}`;
}

export function inBounds(cell: Cell, rows: number, cols: number): boolean {
  return cell.r >= 0 && cell.r < rows && cell.c >= 0 && cell.c < cols;
}

export function getHeadCell(arrow: ArrowEntity): Cell | null {
  const head = arrow.cells[arrow.cells.length - 1];
  return head ?? null;
}

export function cloneArrows(arrows: readonly ArrowEntity[]): ArrowEntity[] {
  return arrows.map((arrow) => ({
    ...arrow,
    cells: arrow.cells.map((cell) => ({ r: cell.r, c: cell.c })),
  }));
}

export function buildOccupancy(arrows: readonly ArrowEntity[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const arrow of arrows) {
    for (const cell of arrow.cells) {
      map.set(cellKey(cell), arrow.id);
    }
  }
  return map;
}

export function findArrowAtCell(arrows: readonly ArrowEntity[], target: Cell): ArrowEntity | null {
  for (const arrow of arrows) {
    const hit = arrow.cells.some((c) => c.r === target.r && c.c === target.c);
    if (hit) {
      return arrow;
    }
  }
  return null;
}

export interface RayParams {
  readonly arrow: ArrowEntity;
  readonly occupancy: ReadonlyMap<string, string>;
  readonly rows: number;
  readonly cols: number;
}

export interface RayResult {
  readonly blockedBy: Cell | null;
  readonly rayCells: readonly Cell[];
}

export function castArrowRay(params: RayParams): RayResult {
  const head = getHeadCell(params.arrow);
  if (!head) {
    return { blockedBy: null, rayCells: [] };
  }
  const delta = DIR_DELTA[params.arrow.dir];
  const rayCells: Cell[] = [];
  let cursor: Cell = { r: head.r + delta.r, c: head.c + delta.c };
  while (inBounds(cursor, params.rows, params.cols)) {
    if (params.occupancy.has(cellKey(cursor))) {
      return { blockedBy: cursor, rayCells };
    }
    rayCells.push(cursor);
    cursor = { r: cursor.r + delta.r, c: cursor.c + delta.c };
  }
  return { blockedBy: null, rayCells };
}

export function findFirstFreeArrow(
  arrows: readonly ArrowEntity[],
  rows: number,
  cols: number,
): ArrowEntity | null {
  const occupancy = buildOccupancy(arrows);
  for (const arrow of arrows) {
    const ray = castArrowRay({ arrow, occupancy, rows, cols });
    if (!ray.blockedBy) {
      return arrow;
    }
  }
  return null;
}

export function verifySolvable(board: {
  readonly rows: number;
  readonly cols: number;
  readonly arrows: readonly ArrowEntity[];
}): ArrowEntity[] | null {
  let remaining = cloneArrows(board.arrows);
  const order: ArrowEntity[] = [];
  while (remaining.length > 0) {
    const nextFree = findFirstFreeArrow(remaining, board.rows, board.cols);
    if (!nextFree) {
      return null;
    }
    order.push(nextFree);
    remaining = remaining.filter((item) => item.id !== nextFree.id);
  }
  return order;
}

export function createBoardState(params: {
  readonly rows: number;
  readonly cols: number;
  readonly arrows: readonly ArrowEntity[];
  readonly maxLives: number;
}): BoardState {
  const initial = cloneArrows(params.arrows);
  return {
    rows: params.rows,
    cols: params.cols,
    arrows: cloneArrows(initial),
    history: [],
    initialArrows: initial,
    moves: 0,
    lives: params.maxLives,
    maxLives: params.maxLives,
  };
}

export function tryTapArrow(
  board: BoardState,
  target: Cell,
  loseLifeOnBlock: boolean,
): { readonly nextBoard: BoardState; readonly outcome: StepOutcome } {
  const arrow = findArrowAtCell(board.arrows, target);
  if (!arrow) {
    return { nextBoard: board, outcome: { kind: 'none' } };
  }
  const occupancy = buildOccupancy(board.arrows);
  const ray = castArrowRay({ arrow, occupancy, rows: board.rows, cols: board.cols });
  if (ray.blockedBy) {
    const nextLives = loseLifeOnBlock ? Math.max(0, board.lives - 1) : board.lives;
    return {
      nextBoard: { ...board, moves: board.moves + 1, lives: nextLives },
      outcome: { kind: 'blocked', arrow, blockerCell: ray.blockedBy, livesLeft: nextLives },
    };
  }
  const remaining = board.arrows.filter((item) => item.id !== arrow.id);
  return {
    nextBoard: {
      ...board,
      arrows: remaining,
      history: [...board.history, cloneArrows(board.arrows)],
      moves: board.moves + 1,
    },
    outcome: {
      kind: 'escaped',
      arrow,
      rayLength: ray.rayCells.length,
      cleared: remaining.length === 0,
    },
  };
}

export function undoMove(board: BoardState): BoardState | null {
  const prev = board.history[board.history.length - 1];
  if (!prev) {
    return null;
  }
  return {
    ...board,
    arrows: cloneArrows(prev),
    history: board.history.slice(0, -1),
  };
}

export function resetBoard(board: BoardState): BoardState {
  return {
    ...board,
    arrows: cloneArrows(board.initialArrows),
    history: [],
    moves: 0,
    lives: board.maxLives,
  };
}
