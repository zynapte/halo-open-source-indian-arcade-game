import { inside } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { computeLayout, cellAt, centerOf } from '../src/view/layout';
import { Stage } from '../src/view/stage';
import { manifest } from '../src/manifest';
import { tilesFrom } from './helpers';

describe('layout', () => {
  it('fits a phone screen: board, header and buttons all on screen', () => {
    const layout = computeLayout(390, 844);
    expect(layout.board.x).toBeGreaterThanOrEqual(0);
    expect(layout.board.x + layout.board.w).toBeLessThanOrEqual(390);
    expect(layout.pop.y + layout.pop.h).toBeLessThanOrEqual(844);
    expect(layout.status.y).toBeGreaterThanOrEqual(64);
    expect(layout.board.y).toBeGreaterThan(layout.sum.y + layout.sum.h);
  });

  it('keeps clear of the notch and gesture bar', () => {
    const plain = computeLayout(390, 844);
    const inset = computeLayout(390, 844, { top: 47, right: 0, bottom: 34, left: 0 });
    expect(inset.status.y).toBe(plain.status.y + 47);
    expect(inset.pop.y + inset.pop.h).toBeLessThanOrEqual(844 - 34);
  });

  it('maps points to cells, treating gaps and outside as misses', () => {
    const layout = computeLayout(390, 844);
    const c = centerOf(layout, 2, 3);
    expect(cellAt(layout, c.x, c.y)).toEqual({ row: 3, col: 2 });
    expect(cellAt(layout, layout.board.x + layout.tile + layout.gap / 2, c.y)).toBeNull();
    expect(cellAt(layout, 0, 0)).toBeNull();
  });

  it('hit-tests the buttons', () => {
    const layout = computeLayout(390, 844);
    expect(inside(layout.pop, { x: layout.pop.x + 5, y: layout.pop.y + 5 })).toBe(true);
    expect(inside(layout.pop, { x: layout.clear.x, y: layout.clear.y })).toBe(false);
  });
});

describe('Stage', () => {
  it('pops removed tiles away and slides the rest into place', () => {
    const stage = new Stage();
    const tiles = tilesFrom(['2', '3']);
    stage.sync(tiles);
    const removed = [tiles[1]!];
    const after = [{ ...tiles[0]!, row: CONFIG.rows - 1 }];
    stage.apply(after, removed);
    stage.update(CONFIG.timing.popMs + CONFIG.timing.slideMs + 50);
    expect([...stage.sprites.keys()]).toEqual([tiles[0]!.id]);
    expect(stage.sprites.get(tiles[0]!.id)?.row).toBeCloseTo(CONFIG.rows - 1, 5);
  });

  it('brings new tiles in from below', () => {
    const stage = new Stage();
    stage.sync([]);
    stage.apply(tilesFrom(['5']));
    const sprite = [...stage.sprites.values()][0]!;
    expect(sprite.alpha).toBe(0);
    expect(sprite.row).toBeGreaterThan(CONFIG.rows - 1);
    stage.update(CONFIG.timing.slideMs + 50);
    expect(sprite.alpha).toBe(1);
  });

  it('shakes then settles', () => {
    const stage = new Stage();
    stage.wobble();
    stage.update(10);
    expect(stage.shake).toBeGreaterThan(0);
    stage.update(CONFIG.timing.shakeMs);
    expect(stage.shake).toBe(0);
  });
});

describe('manifest', () => {
  it('lists classic, timed and daily', () => {
    expect(manifest.modes.map((m) => m.id)).toEqual(['classic', 'timed', 'daily']);
  });
});
