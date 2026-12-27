import type { Rng } from '@halo/game-sdk';
import { CONFIG, DENOMS } from '../config';
import { bagMatches, emptyBag, emptyTray, newCustomer, traySum, wanted } from './orders';
import type { GameEvent, GameState } from './types';

export function createGame(mode: string, reputation: number = CONFIG.reputation): GameState {
  return {
    mode,
    time: 0,
    level: 1,
    served: 0,
    arrivals: 0,
    reputation,
    maxReputation: reputation,
    score: 0,
    phase: 'idle',
    customer: null,
    bag: emptyBag(),
    tray: emptyTray(),
    gap: CONFIG.gapMs,
    alive: true,
    bestTip: 0,
  };
}

/** Takes the customer off the counter and starts the pause before the next one. */
function clearCounter(state: GameState): void {
  state.customer = null;
  state.phase = 'idle';
  state.bag = emptyBag();
  state.tray = emptyTray();
  state.gap = CONFIG.gapMs;
}

/** Pays for a finished service: the sale, a tip for speed, and a bonus for no slips. */
function serve(state: GameState, events: GameEvent[]): void {
  const c = state.customer;
  if (!c) return;
  const tip = Math.round((c.patience / c.maxPatience) * CONFIG.tipMax);
  const exact = c.slips === 0;
  state.score += c.total + tip + (exact ? CONFIG.exactBonus : 0);
  state.bestTip = Math.max(state.bestTip, tip);
  state.served += 1;
  events.push({ type: 'served', sale: c.total, tip, exact });
  clearCounter(state);
  const level = (state.startLevel ?? 1) + Math.floor(state.served / CONFIG.perLevel);
  if (level > state.level) {
    state.level = level;
    events.push({ type: 'level', level });
  }
}

function lose(state: GameState, events: GameEvent[]): void {
  state.reputation -= 1;
  events.push({ type: 'leave' });
  clearCounter(state);
  if (state.reputation <= 0) {
    state.alive = false;
    events.push({ type: 'over' });
  }
}

/** Taps a shelf item: the right one goes in the bag, a wrong one costs patience. */
export function tapItem(state: GameState, item: number): GameEvent[] {
  const c = state.customer;
  if (!state.alive || state.phase !== 'pick' || !c) return [];
  if (!wanted(c.order, state.bag, item)) {
    c.patience -= CONFIG.wrongItemMs;
    c.slips += 1;
    return [{ type: 'bag', ok: false }];
  }
  state.bag[item] = (state.bag[item] ?? 0) + 1;
  const events: GameEvent[] = [{ type: 'bag', ok: true }];
  if (!bagMatches(c.order, state.bag)) return events;
  if (c.change === 0) serve(state, events);
  else state.phase = 'change';
  return events;
}

/** Puts one coin or note on the tray, up to a sensible limit. */
export function tapCoin(state: GameState, denom: number): GameEvent[] {
  if (!state.alive || state.phase !== 'change') return [];
  const value = DENOMS[denom] ?? 0;
  if (traySum(state.tray) + value > CONFIG.maxTray) return [];
  state.tray[denom] = (state.tray[denom] ?? 0) + 1;
  return [{ type: 'tray', sum: traySum(state.tray) }];
}

export function clearTray(state: GameState): GameEvent[] {
  if (state.phase !== 'change') return [];
  state.tray = emptyTray();
  return [{ type: 'tray', sum: 0 }];
}

/** Hands over the change: exact serves the customer, anything else costs patience and clears the tray. */
export function give(state: GameState): GameEvent[] {
  const c = state.customer;
  if (!state.alive || state.phase !== 'change' || !c) return [];
  if (traySum(state.tray) === c.change) {
    const events: GameEvent[] = [];
    serve(state, events);
    return events;
  }
  c.patience -= CONFIG.wrongChangeMs;
  c.slips += 1;
  state.tray = emptyTray();
  return [{ type: 'wrongChange' }];
}

/** Runs the clock: the next customer walks up, and the one at the counter loses patience. */
export function advance(state: GameState, dtMs: number, rng: Rng): GameEvent[] {
  const events: GameEvent[] = [];
  if (!state.alive) return events;
  const dt = Math.min(CONFIG.maxStep, dtMs);
  state.time += dt;
  if (!state.customer) {
    state.gap -= dt;
    if (state.gap > 0) return events;
    state.arrivals += 1;
    state.customer = newCustomer(state.level, rng.fork(`customer-${state.arrivals}`));
    state.phase = 'pick';
    events.push({ type: 'arrive' });
    return events;
  }
  state.customer.patience -= dt;
  if (state.customer.patience <= 0) lose(state, events);
  return events;
}

/** A new run that begins at `level`: its order sizes and customer patience. */
export const atLevel = (state: GameState, level: number): GameState => ({
  ...state,
  level,
  startLevel: level,
});
