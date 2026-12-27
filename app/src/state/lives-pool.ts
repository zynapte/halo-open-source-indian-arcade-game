import {
  initialLives,
  msToNextLife,
  tickLives,
  type LivesConfig,
  type LivesState,
} from '@halo/game-utils';
import { POOL, type LivesView } from './lives-types';

/** The shared pool of lives, brought up to date (a full starting pool when there is none yet). */
export function poolAt(
  games: Record<string, LivesState>,
  config: LivesConfig,
  at: number,
): LivesState {
  return tickLives(games[POOL] ?? initialLives(config), config, at);
}

/** Older saves kept lives per game: the fullest bank becomes the shared pool. Null when nothing needs merging. */
export function mergeBanks(
  games: Record<string, LivesState>,
  config: LivesConfig,
  at: number,
): Record<string, LivesState> | null {
  const keys = Object.keys(games);
  if (keys.length === 0 || (keys.length === 1 && keys[0] === POOL)) return null;
  const banks = keys.map((key) => tickLives(games[key] as LivesState, config, at));
  return { [POOL]: banks.reduce((a, b) => (b.lives > a.lives ? b : a)) };
}

/** Time left of a pack that runs until `until`. */
export const packLeftMs = (until: number, at: number): number => Math.max(0, until - at);

/** What the screens read: the count, the countdown, and whether runs are free right now (welcome week or a pack). */
export function buildView(
  at: { config: LivesConfig; bank: LivesState; now: number },
  trialLeft: number,
  packLeft: number,
): LivesView {
  const { config, bank, now } = at;
  return {
    lives: bank.lives,
    config,
    nextInMs: msToNextLife(bank, config, now),
    isFull: bank.lives >= config.regenCap,
    unlimited: trialLeft > 0 || packLeft > 0,
    trialMsLeft: trialLeft,
    packLeftMs: packLeft,
  };
}
