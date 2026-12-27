import { describe, expect, it } from 'vitest';
import {
  buildOccupancy,
  castArrowRay,
  createBoardState,
  resetBoard,
  tryTapArrow,
  undoMove,
  verifySolvable,
} from '../src/logic/grid';
import { generateBlitzLevel, generateDailyLevel, getCampaignLevel } from '../src/logic/levels';
import type { ArrowEntity } from '../src/logic/types';

describe('Arrow Escape grid raycasting & solver', () => {
  it('allows an unblocked straight arrow to escape', () => {
    const arrows: ArrowEntity[] = [
      {
        id: 'a1',
        cells: [
          { r: 1, c: 0 },
          { r: 1, c: 1 },
        ],
        dir: 'right',
        colorIndex: 0,
      },
    ];
    const board = createBoardState({ rows: 4, cols: 4, arrows, maxLives: 3 });
    const result = tryTapArrow(board, { r: 1, c: 0 }, true);

    expect(result.outcome.kind).toBe('escaped');
    if (result.outcome.kind === 'escaped') {
      expect(result.outcome.cleared).toBe(true);
      expect(result.outcome.rayLength).toBe(2);
    }
    expect(result.nextBoard.arrows).toHaveLength(0);
  });

  it('detects collision blocker and decrements lives when blocked', () => {
    const arrows: ArrowEntity[] = [
      {
        id: 'a1',
        cells: [
          { r: 1, c: 0 },
          { r: 1, c: 1 },
        ],
        dir: 'right',
        colorIndex: 0,
      },
      {
        id: 'a2',
        cells: [
          { r: 1, c: 3 },
          { r: 0, c: 3 },
        ],
        dir: 'up',
        colorIndex: 1,
      },
    ];
    const board = createBoardState({ rows: 4, cols: 4, arrows, maxLives: 3 });
    const result = tryTapArrow(board, { r: 1, c: 1 }, true);

    expect(result.outcome.kind).toBe('blocked');
    if (result.outcome.kind === 'blocked') {
      expect(result.outcome.blockerCell).toEqual({ r: 1, c: 3 });
      expect(result.outcome.livesLeft).toBe(2);
    }
    expect(result.nextBoard.arrows).toHaveLength(2);
  });

  it('raycasts bent L-shaped and self-blocking U-turn arrows accurately', () => {
    const bentClear: ArrowEntity = {
      id: 'bent',
      cells: [
        { r: 2, c: 1 },
        { r: 2, c: 2 },
        { r: 1, c: 2 },
      ],
      dir: 'up',
      colorIndex: 2,
    };
    const uTurnSelfBlocked: ArrowEntity = {
      id: 'uturn',
      cells: [
        { r: 0, c: 1 },
        { r: 0, c: 2 },
        { r: 1, c: 2 },
        { r: 1, c: 1 },
      ],
      dir: 'up',
      colorIndex: 3,
    };

    const occClear = buildOccupancy([bentClear]);
    expect(
      castArrowRay({ arrow: bentClear, occupancy: occClear, rows: 4, cols: 4 }).blockedBy,
    ).toBeNull();

    const occSelf = buildOccupancy([uTurnSelfBlocked]);
    expect(
      castArrowRay({ arrow: uTurnSelfBlocked, occupancy: occSelf, rows: 4, cols: 4 }).blockedBy,
    ).toEqual({
      r: 0,
      c: 1,
    });
  });

  it('keeps the first 30 levels solvable', () => {
    for (let room = 1; room <= 30; room += 1) {
      const level = getCampaignLevel(room);
      expect(level.arrows.length).toBeGreaterThan(0);
      expect(verifySolvable(level)?.length).toBe(level.arrows.length);
    }
  }, 30_000);

  it('generates deterministic, solvable Blitz and Daily levels', () => {
    const dailyA = generateDailyLevel('2026-11-18');
    const dailyB = generateDailyLevel('2026-11-18');
    expect(dailyA.arrows).toEqual(dailyB.arrows);
    expect(verifySolvable(dailyA)).not.toBeNull();

    for (let i = 1; i <= 5; i += 1) {
      const blitz = generateBlitzLevel(i, 'blitz-seed');
      expect(verifySolvable(blitz)).not.toBeNull();
    }
  });

  it('restores state cleanly on undo and reset', () => {
    const arrows: ArrowEntity[] = [
      {
        id: 'a1',
        cells: [
          { r: 0, c: 1 },
          { r: 0, c: 0 },
        ],
        dir: 'left',
        colorIndex: 0,
      },
      {
        id: 'a2',
        cells: [
          { r: 2, c: 2 },
          { r: 2, c: 3 },
        ],
        dir: 'right',
        colorIndex: 1,
      },
    ];
    const initial = createBoardState({ rows: 4, cols: 4, arrows, maxLives: 3 });
    const afterOne = tryTapArrow(initial, { r: 0, c: 0 }, true).nextBoard;
    expect(afterOne.arrows).toHaveLength(1);

    const undone = undoMove(afterOne);
    expect(undone).not.toBeNull();
    expect(undone?.arrows).toHaveLength(2);

    const reset = resetBoard(afterOne);
    expect(reset.arrows).toHaveLength(2);
    expect(reset.history).toHaveLength(0);
    expect(reset.lives).toBe(3);
  });

  it('samples and slices curved snake paths around bends accurately', async () => {
    const { findTappedArrowCell } = await import('../src/view/hit-arrow');
    const { sampleArrowTrack, sliceTrackWindow } = await import('../src/view/spline');
    const board = {
      boardX: 0,
      boardY: 0,
      boardW: 200,
      boardH: 200,
      cellSize: 40,
      padding: 10,
      rows: 4,
      cols: 4,
    };
    const uArrow: ArrowEntity = {
      id: 'u',
      cells: [
        { r: 2, c: 0 },
        { r: 1, c: 0 },
        { r: 1, c: 1 },
        { r: 2, c: 1 },
      ],
      dir: 'down',
      colorIndex: 0,
    };
    const track = sampleArrowTrack(uArrow.cells, uArrow.dir, board, 200);
    expect(track.bodyLen).toBeGreaterThan(80);
    const mid = sliceTrackWindow(track, track.bodyLen * 0.5, track.bodyLen * 1.5, uArrow.dir);
    expect(mid.points.length).toBeGreaterThan(3);

    const hit = findTappedArrowCell({ x: 30, y: 70 }, [uArrow], board);
    expect(hit).not.toBeNull();
  });
});

describe('arrow track geometry', () => {
  const board = {
    boardX: 0,
    boardY: 0,
    boardW: 300,
    boardH: 300,
    padding: 0,
    cellSize: 60,
    rows: 5,
    cols: 5,
  };

  it('rests and starts escaping on the same shape', async () => {
    const { sampleArrowTrack } = await import('../src/view/spline');
    const cells = [
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ];
    for (const dir of ['right', 'up'] as const) {
      const resting = sampleArrowTrack(cells, dir, board, board.cellSize);
      const escaping = sampleArrowTrack(cells, dir, board, 375);
      expect(resting.bodyLen).toBeCloseTo(escaping.bodyLen);
    }
  });

  it('keeps a one-cell arrow long enough to draw', async () => {
    const { sampleArrowTrack } = await import('../src/view/spline');
    const track = sampleArrowTrack([{ r: 0, c: 0 }], 'right', board, 375);
    expect(track.bodyLen).toBeGreaterThan(2);
  });
});
