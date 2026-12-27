import { describe, expect, it } from 'vitest';
import { depthOfRoom } from '../src/logic/generate';
import { buildOccupancy, castArrowRay } from '../src/logic/grid';
import { generateBlitzLevel, getCampaignLevel, targetDepth } from '../src/logic/levels';
import type { LevelDef } from '../src/logic/types';
import { computeSceneLayout } from '../src/view/layout';

function arrowsLeft(level: LevelDef): number {
  let arrows = [...level.arrows];
  for (;;) {
    const occupancy = buildOccupancy(arrows);
    const { rows, cols } = level;
    const blocked = arrows.filter(
      (a) => castArrowRay({ arrow: a, occupancy, rows, cols }).blockedBy,
    );
    if (blocked.length === arrows.length) return arrows.length;
    arrows = blocked;
  }
}

const LEVELS = [1, 2, 3, 5, 8, 10, 13, 16, 20, 24, 27, 30, 31, 50, 100, 250];
const mean = (values: number[]): number => values.reduce((a, b) => a + b, 0) / values.length;

describe('endless levels', () => {
  it('can always be cleared and sit close to the difficulty of the level', () => {
    for (const n of LEVELS) {
      for (const seed of ['a', 'b']) {
        const room = getCampaignLevel(n, seed);
        const depth = depthOfRoom(room.rows, room.cols, room.arrows);
        expect([n, arrowsLeft(room)]).toEqual([n, 0]);
        expect([n, Math.abs(depth - targetDepth(n)) <= 3]).toEqual([n, true]);
      }
    }
  }, 30_000);

  it('gets bigger, fuller and deeper by band', () => {
    const band = (from: number): LevelDef[] =>
      [0, 1, 2, 3, 4].map((i) => getCampaignLevel(from + i, 'band'));
    const bands = [1, 8, 16, 24].map(band);
    const rising = (values: number[]): void =>
      expect(values).toEqual([...values].sort((a, b) => a - b));
    rising(bands.map((b) => mean(b.map((r) => r.arrows.length))));
    rising(bands.map((b) => mean(b.map((r) => depthOfRoom(r.rows, r.cols, r.arrows)))));
    rising(
      bands.map((b) =>
        mean(b.map((r) => r.arrows.reduce((s, a) => s + a.cells.length, 0) / (r.rows * r.cols))),
      ),
    );
  }, 30_000);

  it('makes a different layout for each run', () => {
    expect(getCampaignLevel(12, 'a').arrows).not.toEqual(getCampaignLevel(12, 'b').arrows);
    expect(getCampaignLevel(12, 'a').arrows).toEqual(getCampaignLevel(12, 'a').arrows);
  });

  it('gets harder in blitz too', () => {
    expect(generateBlitzLevel(20, 's').arrows.length).toBeGreaterThan(
      generateBlitzLevel(1, 's').arrows.length * 2,
    );
  });

  it('fits the largest room between the HUD and the buttons on a small phone', () => {
    const view = { width: 360, height: 640, top: 64, bottom: 624 };
    const { board, hudRect, buttons } = computeSceneLayout(view, 11, 9);
    expect(board.boardY).toBeGreaterThanOrEqual(hudRect.y + hudRect.h);
    expect(board.boardY + board.boardH).toBeLessThanOrEqual(buttons[0]!.y);
    expect(board.boardW).toBeLessThanOrEqual(view.width);
  });
});
