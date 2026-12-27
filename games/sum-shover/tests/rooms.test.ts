import { describe, expect, it } from 'vitest';
import { createBoardFromLevel, findEquations, stepBoard } from '../src/index';
import { buildRoom } from '../src/logic/room-generator';

describe('endless rooms', () => {
  it('start unsolved and are cleared by their recorded solution', () => {
    for (const level of [1, 3, 6, 9, 14, 18, 24, 30, 36, 50, 100]) {
      for (const seed of ['a', 'b', 'c']) {
        const room = buildRoom(level, seed);
        const board = createBoardFromLevel(room.level);
        expect(findEquations(board.blocks, board.width, board.height)).toHaveLength(0);
        for (const dir of room.solution) stepBoard(board, dir);
        expect([level, seed, board.won]).toEqual([level, seed, true]);
      }
    }
  }, 60_000);

  it('differ between runs and need more pushes on later levels', () => {
    expect(buildRoom(10, 'a').level.map).not.toEqual(buildRoom(10, 'b').level.map);
    const mean = (level: number): number =>
      ['a', 'b', 'c', 'd'].reduce((sum, s) => sum + buildRoom(level, s).pushes, 0) / 4;
    const values = [1, 8, 16, 24, 36].map(mean);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  }, 60_000);
});
