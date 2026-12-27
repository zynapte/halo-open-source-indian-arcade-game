import { describe, expect, it } from 'vitest';
import { WaterSortGame } from '../src/water-sort-game';

interface Internals {
  ctx: unknown;
  load(saved: unknown): { mode: string } | null;
  begin(mode: string, seed: string, resume: boolean): void;
  save(): { snapshot: { mode: string; level: number }; timeLeftMs: number; blitzUndos: number };
}

describe('resuming a run', () => {
  it('keeps mode, board, clock and undos', () => {
    const game = new WaterSortGame() as unknown as Internals;
    game.ctx = { report: { score: () => {} } };
    const snapshot = { tubes: [], moves: 4, score: 100, level: 3, mode: 'blitz' };
    const saved = { snapshot, timeLeftMs: 42_000, blitzUndos: 1 };
    expect(game.load(saved)?.mode).toBe('blitz');
    game.begin('blitz', 's', true);
    const again = game.save();
    expect(again.snapshot.mode).toBe('blitz');
    expect(again.snapshot.level).toBe(3);
    expect([again.timeLeftMs, again.blitzUndos]).toEqual([42_000, 1]);
  });
});
