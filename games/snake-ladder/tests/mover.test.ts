import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { Mover } from '../src/mover';
import { cellOf } from '../src/logic/board';

describe('Mover', () => {
  it('hops square by square and finishes on the landing square', () => {
    const mover = new Mover();
    mover.place(0, 3);
    mover.walk(0, { from: 3, landed: 6, to: 6 });
    expect(mover.busy).toBe(true);
    mover.update(CONFIG.hopMs * 1.5);
    expect(mover.spot(0).col).toBeGreaterThan(cellOf(3).col);
    expect(mover.spot(0).col).toBeLessThan(cellOf(6).col);
    mover.update(CONFIG.hopMs * 5);
    expect(mover.busy).toBe(false);
    expect(mover.spot(0)).toEqual(cellOf(6));
  });

  it('slides along a snake or ladder after the hops', () => {
    const mover = new Mover();
    mover.place(1, 0);
    mover.walk(1, { from: 0, landed: 1, to: 38 });
    mover.update(CONFIG.hopMs + 10);
    expect(mover.busy).toBe(true);
    mover.update(2000);
    expect(mover.busy).toBe(false);
    expect(mover.spot(1)).toEqual(cellOf(38));
  });

  it('place stops any walk and an empty move is ignored', () => {
    const mover = new Mover();
    mover.walk(0, { from: 5, landed: 5, to: 5 });
    expect(mover.busy).toBe(false);
    mover.walk(0, { from: 1, landed: 4, to: 4 });
    mover.place(0, 10);
    expect(mover.busy).toBe(false);
    expect(mover.spot(0)).toEqual(cellOf(10));
  });
});

describe('Mover animation helpers', () => {
  it('lifts the token mid-hop and reports landings', () => {
    const mover = new Mover();
    mover.place(0, 3);
    mover.walk(0, { from: 3, landed: 5, to: 5 });
    mover.update(CONFIG.hopMs / 2);
    expect(mover.pose(0).lift).toBeGreaterThan(0.3);
    mover.update(CONFIG.hopMs / 2 + 1);
    expect(mover.takeLandings()).toHaveLength(1);
    expect(mover.takeLandings()).toHaveLength(0);
    mover.update(CONFIG.hopMs * 3);
    expect(mover.pose(0)).toEqual({ lift: 0, scale: 1, spin: 0 });
  });

  it('tells snake slides from ladder slides and spins the bitten token', () => {
    const snake = new Mover();
    snake.place(0, 0);
    snake.walk(0, { from: 0, landed: 1, to: 1 });
    snake.update(1000);
    snake.place(0, 30);
    snake.walk(0, { from: 29, landed: 30, to: 10 });
    snake.update(CONFIG.hopMs + 200);
    expect(snake.sliding(0)).toBe('snake');
    expect(snake.pose(0).spin).toBeGreaterThan(0);
    const ladder = new Mover();
    ladder.place(1, 4);
    ladder.walk(1, { from: 3, landed: 4, to: 14 });
    ladder.update(CONFIG.hopMs + 100);
    expect(ladder.sliding(1)).toBe('ladder');
    expect(ladder.pose(1).spin).toBe(0);
  });
});
