import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { WaterSortGameLogic } from '../src/logic/game';
import { getLevelConfig } from '../src/logic/levels';
import {
  applyPour,
  calculatePourCount,
  canPour,
  generatePuzzle,
  isPuzzleSolved,
  isTubeCompleted,
} from '../src/logic/puzzle';
import type { TubeState } from '../src/logic/types';
import { manifest } from '../src/manifest';

describe('Water Color Sort manifest', () => {
  it('declares id, flask icon, and standard modes', () => {
    expect(manifest.id).toBe('water-sort');
    expect(manifest.icon).toBe('flask');
    expect(manifest.modes.map((m) => m.id)).toEqual(['levels', 'blitz', 'daily']);
    expect(manifest.scoring.direction).toBe('higher');
  });
});

describe('puzzle logic and rules', () => {
  it('correctly identifies completed tube', () => {
    const fullSame: TubeState = { id: 0, capacity: 4, segments: [1, 1, 1, 1] };
    const fullMixed: TubeState = { id: 1, capacity: 4, segments: [1, 1, 2, 1] };
    const halfSame: TubeState = { id: 2, capacity: 4, segments: [1, 1] };
    const empty: TubeState = { id: 3, capacity: 4, segments: [] };

    expect(isTubeCompleted(fullSame)).toBe(true);
    expect(isTubeCompleted(fullMixed)).toBe(false);
    expect(isTubeCompleted(halfSame)).toBe(false);
    expect(isTubeCompleted(empty)).toBe(false);
  });

  it('validates pour rules between tubes', () => {
    const source: TubeState = { id: 0, capacity: 4, segments: [0, 1, 2, 2] };
    const matchingDest: TubeState = { id: 1, capacity: 4, segments: [3, 2] };
    const emptyDest: TubeState = { id: 2, capacity: 4, segments: [] };
    const fullDest: TubeState = { id: 3, capacity: 4, segments: [2, 2, 2, 2] };
    const mismatchDest: TubeState = { id: 4, capacity: 4, segments: [3, 1] };

    expect(canPour(source, matchingDest)).toBe(true);
    expect(canPour(source, emptyDest)).toBe(true);
    expect(canPour(source, fullDest)).toBe(false);
    expect(canPour(source, mismatchDest)).toBe(false);
    expect(canPour(source, source)).toBe(false);
  });

  it('calculates consecutive matching top segments up to available space', () => {
    const sourceTwo: TubeState = { id: 0, capacity: 4, segments: [0, 1, 2, 2] };
    const targetWithTwoSpaces: TubeState = { id: 1, capacity: 4, segments: [3, 2] };
    const targetWithOneSpace: TubeState = { id: 2, capacity: 4, segments: [3, 3, 2] };

    expect(calculatePourCount(sourceTwo, targetWithTwoSpaces)).toBe(2);
    expect(calculatePourCount(sourceTwo, targetWithOneSpace)).toBe(1);
  });

  it('applies pour transition immutably', () => {
    const tubes: TubeState[] = [
      { id: 0, capacity: 4, segments: [0, 1, 2, 2] },
      { id: 1, capacity: 4, segments: [3, 2] },
    ];

    const result = applyPour(tubes, 0, 1);
    expect(result).not.toBeNull();
    expect(result!.move).toEqual({ from: 0, to: 1, color: 2, count: 2 });
    expect(result!.tubes[0]!.segments).toEqual([0, 1]);
    expect(result!.tubes[1]!.segments).toEqual([3, 2, 2, 2]);
  });
});

describe('puzzle generation and levels', () => {
  it('generates puzzle with correct tube count and segment distribution', () => {
    const rng = createRng('test-seed-42');
    const config = getLevelConfig(1); // 3 colors, 2 empty = 5 tubes
    const tubes = generatePuzzle(config, rng);

    expect(tubes).toHaveLength(5);
    const totalSegments = tubes.reduce((acc, t) => acc + t.segments.length, 0);
    expect(totalSegments).toBe(3 * CONFIG.tubeCapacity);

    // Segment counts per color should equal 4
    const colorCounts: Record<number, number> = {};
    for (const t of tubes) {
      for (const c of t.segments) {
        colorCounts[c] = (colorCounts[c] ?? 0) + 1;
      }
    }
    expect(Object.keys(colorCounts)).toHaveLength(3);
    for (const c of Object.keys(colorCounts)) {
      expect(colorCounts[Number(c)]).toBe(4);
    }
  });

  it('progressively scales level difficulty', () => {
    const l1 = getLevelConfig(1);
    const l10 = getLevelConfig(10);
    const l30 = getLevelConfig(30);
    const l50 = getLevelConfig(50);

    expect(l1.colors).toBe(3);
    expect(l10.colors).toBe(5);
    expect(l30.colors).toBe(7);
    expect(l50.colors).toBe(10);
  });
});

describe('game flow and undo', () => {
  it('manages moves, score, and undo history', () => {
    const logic = new WaterSortGameLogic('levels');
    logic.initCustom([
      { id: 0, capacity: 4, segments: [0, 1] },
      { id: 1, capacity: 4, segments: [0] },
      { id: 2, capacity: 4, segments: [] },
    ]);

    expect(logic.moves).toBe(0);
    const move = logic.pour(0, 2);
    expect(move).not.toBeNull();
    expect(logic.moves).toBe(1);
    expect(logic.tubes[0]!.segments).toEqual([0]);
    expect(logic.tubes[2]!.segments).toEqual([1]);

    // Undo reverts back
    const undid = logic.undo();
    expect(undid).toBe(true);
    expect(logic.tubes[0]!.segments).toEqual([0, 1]);
    expect(logic.tubes[2]!.segments).toEqual([]);
  });

  it('detects win condition when all tubes are sorted', () => {
    const tubes: TubeState[] = [
      { id: 0, capacity: 4, segments: [0, 0, 0, 0] },
      { id: 1, capacity: 4, segments: [1, 1, 1, 1] },
      { id: 2, capacity: 4, segments: [] },
    ];
    expect(isPuzzleSolved(tubes)).toBe(true);

    const logic = new WaterSortGameLogic('levels');
    logic.initCustom([
      { id: 0, capacity: 4, segments: [0, 0, 0] },
      { id: 1, capacity: 4, segments: [1, 1, 1, 1] },
      { id: 2, capacity: 4, segments: [0] },
    ]);
    expect(logic.won).toBe(false);

    logic.pour(2, 0);
    expect(logic.won).toBe(true);
    expect(logic.tubes[0]!.segments).toEqual([0, 0, 0, 0]);
  });
});

describe('water sort scoring', () => {
  it('pays nothing for pouring back and forth, and undo takes points back', () => {
    const logic = new WaterSortGameLogic('levels');
    logic.initCustom([
      { id: 0, capacity: 4, segments: [1, 1] },
      { id: 1, capacity: 4, segments: [] },
      { id: 2, capacity: 4, segments: [1, 1] },
      { id: 3, capacity: 4, segments: [2] },
    ]);
    logic.pour(0, 1);
    logic.pour(1, 0);
    expect(logic.score).toBe(0);
    logic.pour(0, 2);
    expect(logic.score).toBeGreaterThan(0);
    logic.undo();
    expect(logic.score).toBe(0);
  });
});
