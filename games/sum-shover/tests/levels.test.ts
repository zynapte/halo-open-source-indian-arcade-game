import { describe, expect, it } from 'vitest';
import {
  CAMPAIGN_LEVELS,
  createBoardFromLevel,
  findEquations,
  getCampaignLevel,
  stepBoard,
} from '../src/index';
import type { Direction } from '../src/logic/types';

function countChar(map: string[], target: string): number {
  let count = 0;
  for (const row of map) for (const ch of row) if (ch === target) count += 1;
  return count;
}

function runSequence(levelNumber: number, seq: Array<[Direction, number]>): boolean {
  const board = createBoardFromLevel(getCampaignLevel(levelNumber));
  for (const [dir, times] of seq) {
    for (let i = 0; i < times; i += 1) stepBoard(board, dir);
  }
  return board.won;
}

const SEQ_6: Array<[Direction, number]> = [
  ['right', 3],
  ['down', 1],
  ['left', 2],
  ['up', 1],
  ['left', 1],
  ['down', 3],
  ['up', 2],
  ['right', 5],
  ['down', 1],
  ['left', 2],
  ['up', 1],
  ['left', 1],
  ['down', 2],
  ['down', 2],
  ['right', 3],
];
const SEQ_15: Array<[Direction, number]> = [
  ['down', 3],
  ['right', 3],
  ['left', 1],
  ['down', 2],
  ['right', 1],
  ['up', 2],
  ['down', 3],
  ['right', 1],
];
const SEQ_23: Array<[Direction, number]> = [
  ['right', 6],
  ['down', 3],
  ['left', 3],
  ['up', 1],
  ['down', 2],
  ['up', 2],
  ['left', 2],
  ['down', 4],
  ['right', 5],
];
const SEQ_26: Array<[Direction, number]> = [
  ['right', 2],
  ['down', 1],
  ['left', 1],
  ['up', 1],
  ['left', 1],
  ['down', 1],
  ['down', 2],
  ['right', 5],
  ['down', 4],
  ['left', 1],
];
const SEQ_29: Array<[Direction, number]> = [
  ['down', 3],
  ['right', 3],
  ['up', 1],
  ['right', 2],
  ['down', 1],
  ['left', 1],
  ['up', 1],
  ['left', 1],
  ['down', 2],
  ['right', 1],
  ['down', 3],
  ['right', 3],
];
const SEQ_30: Array<[Direction, number]> = [
  ['right', 5],
  ['down', 2],
  ['left', 1],
  ['down', 1],
  ['left', 2],
  ['up', 1],
  ['down', 1],
  ['right', 3],
  ['left', 1],
  ['down', 2],
  ['right', 3],
  ['down', 2],
];

describe('Campaign 30-level structural verification', () => {
  it('contains 30 sequential levels with valid boards and zero pre-solved equations', () => {
    expect(CAMPAIGN_LEVELS).toHaveLength(30);
    CAMPAIGN_LEVELS.forEach((lvl, idx) => {
      expect(lvl.number).toBe(idx + 1);
      expect(lvl.map.length).toBeGreaterThanOrEqual(8);
      expect(lvl.map.length).toBeLessThanOrEqual(10);
      const width = lvl.map[0]?.length ?? 0;
      for (const row of lvl.map) expect(row.length).toBe(width);
      expect(countChar(lvl.map, 'B')).toBe(1);
      expect(countChar(lvl.map, 'G')).toBe(1);
      const board = createBoardFromLevel(lvl);
      expect(findEquations(board.blocks, board.width, board.height)).toHaveLength(0);
    });
  });
});

describe('Representative walkthrough verification', () => {
  it('solves Levels 6 and 15', () => {
    expect(runSequence(6, SEQ_6)).toBe(true);
    expect(runSequence(15, SEQ_15)).toBe(true);
  });

  it('solves Levels 23, 26, 29, and 30', () => {
    expect(runSequence(23, SEQ_23)).toBe(true);
    expect(runSequence(26, SEQ_26)).toBe(true);
    expect(runSequence(29, SEQ_29)).toBe(true);
    expect(runSequence(30, SEQ_30)).toBe(true);
  });
});
