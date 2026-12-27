import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG, DENOMS, ITEMS } from '../src/config';
import { advance, clearTray, createGame, give, tapCoin, tapItem } from '../src/logic/game';
import { newCustomer, noteFor, totalOf, traySum } from '../src/logic/orders';
import type { Customer, GameState } from '../src/logic/types';

const rng = (s = 'n') => createRng(s);

/** A game with one customer waiting: one Maggi (14) paid with a 20 note, so the change is 6. */
function withCustomer(over: Partial<Customer> = {}): GameState {
  const s = createGame('classic');
  s.phase = 'pick';
  const maggi = ITEMS.findIndex((i) => i.id === 'maggi');
  s.customer = {
    order: [{ item: maggi, qty: 1 }],
    total: 14,
    paid: 20,
    change: 6,
    patience: 10000,
    maxPatience: 10000,
    slips: 0,
    ...over,
  };
  return s;
}
const maggi = ITEMS.findIndex((i) => i.id === 'maggi');
const denom = (v: number) => DENOMS.indexOf(v);

describe('customers', () => {
  it('are identical for the same seed and different for another', () => {
    const queue = (seed: string) => {
      const r = rng(seed);
      return Array.from({ length: 8 }, (_, i) => newCustomer(1 + i, r)).map((c) => [
        c.total,
        c.paid,
      ]);
    };
    expect(queue('a')).toEqual(queue('a'));
    expect(queue('a')).not.toEqual(queue('b'));
  });

  it('always pay with a note that covers the bill, so the change is never negative', () => {
    const r = rng('pay');
    for (let level = 1; level <= 12; level += 1) {
      const c = newCustomer(level, r);
      expect(c.paid).toBeGreaterThanOrEqual(c.total);
      expect(c.change).toBe(c.paid - c.total);
      expect(c.total).toBe(totalOf(c.order));
    }
  });

  it('only ask for the cheap items in the first levels, and for more things later', () => {
    const r = rng('mix');
    for (let i = 0; i < 40; i += 1)
      expect(newCustomer(1, r).order.every((l) => l.item < CONFIG.cheap)).toBe(true);
    expect(noteFor(14, rng())).toBeGreaterThanOrEqual(14);
  });

  it('walk up after the gap, and lose patience while waiting at the counter', () => {
    const s = createGame('classic');
    const r = rng();
    const events = Array.from({ length: 10 }, () => advance(s, 100, r)).flat();
    expect(events.map((e) => e.type)).toEqual(['arrive']);
    const before = s.customer?.patience ?? 0;
    advance(s, 100, r);
    expect(s.customer?.patience).toBe(before - 100);
  });
});

describe('serving', () => {
  it('a wrong item costs patience and counts as a slip', () => {
    const s = withCustomer();
    const events = tapItem(
      s,
      ITEMS.findIndex((i) => i.id === 'oil'),
    );
    expect(events[0]).toEqual({ type: 'bag', ok: false });
    expect(s.customer?.patience).toBe(10000 - CONFIG.wrongItemMs);
    expect(s.customer?.slips).toBe(1);
  });

  it('a full bag moves on to the change, or serves straight away when nothing is owed', () => {
    const s = withCustomer();
    tapItem(s, maggi);
    expect(s.phase).toBe('change');
    const exact = withCustomer({ paid: 14, change: 0 });
    const events = tapItem(exact, maggi);
    expect(events.some((e) => e.type === 'served')).toBe(true);
    expect(exact.customer).toBeNull();
  });

  it('exact change serves the customer with the sale, a tip and the no-slip bonus', () => {
    const s = withCustomer();
    tapItem(s, maggi);
    [denom(5), denom(1)].forEach((d) => tapCoin(s, d));
    expect(traySum(s.tray)).toBe(6);
    const events = give(s);
    const served = events.find((e) => e.type === 'served');
    expect(served).toMatchObject({ sale: 14, tip: CONFIG.tipMax, exact: true });
    expect(s.score).toBe(14 + CONFIG.tipMax + CONFIG.exactBonus);
    expect(s.served).toBe(1);
  });

  it('wrong change costs patience, clears the tray and loses the bonus', () => {
    const s = withCustomer();
    tapItem(s, maggi);
    tapCoin(s, denom(10));
    expect(give(s)[0]?.type).toBe('wrongChange');
    expect(traySum(s.tray)).toBe(0);
    expect(s.customer?.patience).toBe(10000 - CONFIG.wrongChangeMs);
    expect(s.customer?.slips).toBe(1);
  });

  it('clearing the tray takes the coins back', () => {
    const s = withCustomer();
    tapItem(s, maggi);
    tapCoin(s, denom(5));
    clearTray(s);
    expect(traySum(s.tray)).toBe(0);
  });

  it('the tray has a limit', () => {
    const s = withCustomer();
    tapItem(s, maggi);
    for (let i = 0; i < 20; i += 1) tapCoin(s, denom(100));
    expect(traySum(s.tray)).toBeLessThanOrEqual(CONFIG.maxTray);
  });
});

describe('the shop', () => {
  it('levels up every few customers served', () => {
    const s = withCustomer({ paid: 14, change: 0 });
    s.served = CONFIG.perLevel - 1;
    const events = tapItem(s, maggi);
    expect(events.some((e) => e.type === 'level')).toBe(true);
    expect(s.level).toBe(2);
  });

  it('a customer who runs out of patience leaves and costs reputation', () => {
    const s = withCustomer({ patience: 50 });
    const events = advance(s, 80, rng());
    expect(events[0]?.type).toBe('leave');
    expect(s.reputation).toBe(CONFIG.reputation - 1);
    expect(s.customer).toBeNull();
  });

  it('closes after the last strike and then stands still', () => {
    const s = withCustomer({ patience: 10 });
    s.reputation = 1;
    const events = advance(s, 50, rng());
    expect(events.map((e) => e.type)).toEqual(['leave', 'over']);
    expect(s.alive).toBe(false);
    expect(advance(s, 50, rng())).toEqual([]);
  });
});

describe('lives modes', () => {
  it('starts with the reputation of the mode', () => {
    expect(createGame('classic').reputation).toBe(3);
    expect(createGame('classic', 1)).toMatchObject({ reputation: 1, maxReputation: 1 });
    expect(createGame('classic', 5).maxReputation).toBe(5);
  });
});
