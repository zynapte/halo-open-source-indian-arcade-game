import { describe, expect, it } from 'vitest';
import {
  computeStars,
  createBoardFromLevel,
  evaluateEquationValues,
  findEquations,
  generateBlitzLevel,
  generateDailyLevel,
  getCampaignLevel,
  stepBoard,
  undoBoard,
} from '../src/index';
import type { BlockEntity, LevelDefinition } from '../src/logic/types';

function makeBlocks(specs: Array<{ val: string; x: number; y: number }>): BlockEntity[] {
  return specs.map((s, idx) => ({
    id: `t_${idx}`,
    kind: s.val >= '0' && s.val <= '9' ? 'digit' : 'operator',
    value: s.val as BlockEntity['value'],
    x: s.x,
    y: s.y,
  }));
}

const BLOCK_TEST_LEVEL: LevelDefinition = {
  id: 'test-1',
  number: 1,
  title: 'Test',
  tier: 'Test',
  par: 6,
  requiredEquations: 1,
  hint: '',
  map: [
    '########',
    '#B..2..#',
    '#......#',
    '#.1+.=3#',
    '#......#',
    '#....32#',
    '#....G.#',
    '########',
  ],
};

describe('Equation evaluation and board scanning', () => {
  it('validates addition, subtraction, multiplication, and exact division', () => {
    expect(evaluateEquationValues(['3', '+', '4', '=', '7'])).toBe(true);
    expect(evaluateEquationValues(['8', '-', '5', '=', '3'])).toBe(true);
    expect(evaluateEquationValues(['4', '×', '2', '=', '8'])).toBe(true);
    expect(evaluateEquationValues(['8', '÷', '2', '=', '4'])).toBe(true);
    expect(evaluateEquationValues(['7', '=', '3', '+', '4'])).toBe(true);
    expect(evaluateEquationValues(['5', '=', '5'])).toBe(true);
  });

  it('rejects division by zero, fractional quotients, and false sums', () => {
    expect(evaluateEquationValues(['8', '÷', '0', '=', '0'])).toBe(false);
    expect(evaluateEquationValues(['7', '÷', '2', '=', '3'])).toBe(false);
    expect(evaluateEquationValues(['2', '+', '2', '=', '5'])).toBe(false);
  });

  it('detects both horizontal and vertical 5-block equations on a grid', () => {
    const blocks = makeBlocks([
      { val: '1', x: 1, y: 2 },
      { val: '+', x: 2, y: 2 },
      { val: '2', x: 3, y: 2 },
      { val: '=', x: 4, y: 2 },
      { val: '3', x: 5, y: 2 },
      { val: '9', x: 6, y: 1 },
      { val: '-', x: 6, y: 2 },
      { val: '4', x: 6, y: 3 },
      { val: '=', x: 6, y: 4 },
      { val: '5', x: 6, y: 5 },
    ]);
    const matches = findEquations(blocks, 8, 8);
    expect(matches).toHaveLength(2);
    expect(matches[0]?.orientation).toBe('horizontal');
    expect(matches[1]?.orientation).toBe('vertical');
  });
});

describe('Sokoban pushing and lock rules', () => {
  it('prevents pushing two blocks simultaneously or pushing into walls', () => {
    const board = createBoardFromLevel(BLOCK_TEST_LEVEL);
    expect(stepBoard(board, 'left').blocked).toBe(true);
    expect(board.moves).toBe(0);

    board.player = { x: 4, y: 5 };
    expect(stepBoard(board, 'right').blocked).toBe(true);
  });

  it('does not win if Billy steps on a locked chest', () => {
    const board = createBoardFromLevel(getCampaignLevel(1));
    board.player = { x: 5, y: 5 };
    const step = stepBoard(board, 'down');
    expect(step.moved).toBe(true);
    expect(step.won).toBe(false);
    expect(board.won).toBe(false);
  });
});

describe('Undo stack and level win completion', () => {
  it('completes level 1 via Sokoban pushes and supports full undo', () => {
    const board = createBoardFromLevel(getCampaignLevel(1));
    for (let i = 0; i < 3; i += 1) stepBoard(board, 'right');
    const bustStep = stepBoard(board, 'down');
    expect(bustStep.pushed).toBe(true);
    expect(bustStep.busted).toHaveLength(1);
    expect(bustStep.unlockedChest).toBe(true);
    expect(board.blocks.length).toBe(0);

    expect(undoBoard(board)).toBe(true);
    expect(board.chestUnlocked).toBe(false);
    expect(board.blocks.length).toBe(5);

    stepBoard(board, 'down');
    expect(board.chestUnlocked).toBe(true);
    stepBoard(board, 'down');
    stepBoard(board, 'down');
    stepBoard(board, 'right');
    stepBoard(board, 'down');
    expect(stepBoard(board, 'down').won).toBe(true);
    expect(computeStars(board.moves, board.par)).toBe(2);
  });
});

describe('Blitz and Daily seeded level generation', () => {
  it('generates deterministic Daily and Blitz boards', () => {
    const d1 = generateDailyLevel('2026-11-18');
    const d2 = generateDailyLevel('2026-11-18');
    expect(d1.map).toEqual(d2.map);
    expect(d1.requiredEquations).toBe(2);

    const b1 = generateBlitzLevel(1, 'seedA');
    const b2 = generateBlitzLevel(1, 'seedA');
    expect(b1.map).toEqual(b2.map);
    expect(b1.requiredEquations).toBe(1);
  });
});
