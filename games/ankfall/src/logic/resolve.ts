import { CONFIG } from '../config';
import { anchorOf, findGroups, settle, type Group } from './board';
import type { Board, Resolution, Step } from './types';

const nextTarget = (target: number): number => target * CONFIG.targetFactor;

function step(kind: Step['kind'], board: Board, rest: Partial<Step> = {}): Step {
  return { kind, board, removed: [], changed: [], chain: 0, points: 0, ...rest };
}

/** Merge each group into one tile worth value x size, kept at the group's anchor. */
function mergeGroups(board: Board, groups: Group[], chain: number): { board: Board; step: Step } {
  let next = board;
  const removed: Step['removed'] = [];
  const changed: number[] = [];
  let points = 0;
  for (const group of groups) {
    const anchor = anchorOf(group.cells);
    const keeper = next.get(anchor.x, anchor.y);
    if (!keeper) continue;
    const value = group.value * group.cells.length;
    for (const cell of group.cells) {
      const tile = next.get(cell.x, cell.y);
      if (!tile || tile.id === keeper.id) continue;
      removed.push({ id: tile.id, into: keeper.id });
      next = next.set(cell.x, cell.y, null);
    }
    next = next.set(anchor.x, anchor.y, { id: keeper.id, value });
    changed.push(keeper.id);
    points += value * chain;
  }
  return { board: next, step: step('merge', next, { removed, changed, chain, points }) };
}

/** Clear every tile that reached the target; returns null when none did. */
function cashOut(board: Board, target: number, chain: number): { board: Board; step: Step } | null {
  let next = board;
  const removed: Step['removed'] = [];
  let points = 0;
  for (const { x, y, value } of board.entries()) {
    if (value.value < target) continue;
    removed.push({ id: value.id, into: null });
    points += value.value * CONFIG.scores.cashOut;
    next = next.set(x, y, null);
  }
  return removed.length === 0
    ? null
    : { board: next, step: step('cash', next, { removed, chain, points }) };
}

/**
 * Settle the board, merge equal neighbours (each pass raises the chain multiplier) and cash out
 * tiles that reached the target, repeating until nothing changes.
 */
export function resolveBoard(
  start: Board,
  target: number,
  nextId: number,
  lead: Step[] = [],
): Resolution {
  let board = start;
  let goal = target;
  let chain = 0;
  let cashed = 0;
  let points = lead.reduce((sum, item) => sum + item.points, 0);
  const steps: Step[] = [...lead];
  for (;;) {
    const fallen = settle(board);
    if (fallen.moved) steps.push(step('fall', fallen.board, { chain }));
    board = fallen.board;
    const groups = findGroups(board);
    if (groups.length > 0) {
      chain++;
      const merged = mergeGroups(board, groups, chain);
      board = merged.board;
      points += merged.step.points;
      steps.push(merged.step);
      continue;
    }
    const cash = cashOut(board, goal, chain);
    if (!cash) break;
    board = cash.board;
    points += cash.step.points;
    steps.push(cash.step);
    cashed++;
    goal = nextTarget(goal);
  }
  return { board, steps, points, chain, cashed, target: goal, nextId };
}
