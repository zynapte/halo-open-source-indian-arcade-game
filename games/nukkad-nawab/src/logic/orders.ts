import type { Rng } from '@halo/game-sdk';
import { CONFIG, DENOMS, ITEMS, NOTES } from '../config';
import type { Customer, OrderLine } from './types';

/** A bill bigger than any note is paid with the next hundred. */
const LARGE_STEP = 100;

export const totalOf = (order: readonly OrderLine[]): number =>
  order.reduce((sum, line) => sum + (ITEMS[line.item]?.price ?? 0) * line.qty, 0);

export const traySum = (tray: readonly number[]): number =>
  tray.reduce((sum, n, i) => sum + n * (DENOMS[i] ?? 0), 0);

export const emptyBag = (): number[] => ITEMS.map(() => 0);
export const emptyTray = (): number[] => DENOMS.map(() => 0);

/** How many different things a customer may ask for, and how many of each, at this level. */
export const lineLimit = (level: number): number =>
  Math.min(CONFIG.maxLines, 1 + Math.ceil(level / 2));

export const qtyLimit = (level: number): number => (level >= CONFIG.richFrom ? CONFIG.maxQty : 2);

export const patienceFor = (level: number, lines: number): number =>
  Math.max(
    CONFIG.patience.min,
    CONFIG.patience.base - CONFIG.patience.perLevel * (level - 1) + CONFIG.patience.perItem * lines,
  );

function pickItems(level: number, count: number, rng: Rng): number[] {
  const pool = ITEMS.map((_, i) => i).filter((i) => level >= CONFIG.richFrom || i < CONFIG.cheap);
  return rng.shuffle(pool).slice(0, count);
}

/** The smallest note that covers the bill, sometimes the next one up so the change is harder. */
export function noteFor(total: number, rng: Rng): number {
  const at = NOTES.findIndex((n) => n >= total);
  if (at < 0) return Math.ceil(total / LARGE_STEP) * LARGE_STEP;
  const base = at;
  const next = rng.chance(CONFIG.bigNote) ? Math.min(NOTES.length - 1, base + 1) : base;
  return NOTES[next] ?? total;
}

/** Everything about a new customer comes from the rng, so a daily seed sends the same queue to everyone. */
export function newCustomer(level: number, rng: Rng): Customer {
  const lines = rng.int(1, lineLimit(level));
  const order = pickItems(level, lines, rng).map((item) => ({
    item,
    qty: rng.int(1, qtyLimit(level)),
  }));
  const total = totalOf(order);
  const paid = noteFor(total, rng);
  const patience = patienceFor(level, order.length);
  return { order, total, paid, change: paid - total, patience, maxPatience: patience, slips: 0 };
}

/** True once the bag holds exactly what was asked for. */
export const bagMatches = (order: readonly OrderLine[], bag: readonly number[]): boolean =>
  ITEMS.every((_, i) => (bag[i] ?? 0) === (order.find((l) => l.item === i)?.qty ?? 0));

/** True when one more of this item still belongs in the bag. */
export const wanted = (
  order: readonly OrderLine[],
  bag: readonly number[],
  item: number,
): boolean => (bag[item] ?? 0) < (order.find((l) => l.item === item)?.qty ?? 0);
