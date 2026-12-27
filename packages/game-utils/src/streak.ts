import { dayKey, previousDayKey } from './lives';

export interface StreakState {
  count: number;
  /** Day key of the last day that counted. */
  lastDay: string;
  best: number;
}

export const EMPTY_STREAK: StreakState = { count: 0, lastDay: '', best: 0 };

/** Mark today as played. Consecutive days extend the streak; a gap restarts it at 1. */
export function touchStreak(state: StreakState, now: number): StreakState {
  const today = dayKey(now);
  if (state.lastDay === today) return state;
  const count = state.lastDay === previousDayKey(now) ? state.count + 1 : 1;
  return { count, lastDay: today, best: Math.max(state.best, count) };
}

/** The streak the player would still see today: broken if a whole day was skipped. */
export function liveStreak(state: StreakState, now: number): number {
  if (state.lastDay === dayKey(now) || state.lastDay === previousDayKey(now)) return state.count;
  return 0;
}

/** True when there is a streak worth keeping that has not been extended today. */
export function streakAtRisk(state: StreakState, now: number): boolean {
  return state.lastDay === previousDayKey(now) && state.count > 0;
}

/**
 * Seven dots for the last week, oldest first and today last. A dot is lit for each day of the
 * current streak; if today is not played yet the streak ends on the dot before it.
 */
export function weekDots(state: StreakState, now: number): boolean[] {
  const today = dayKey(now);
  const gap = state.lastDay === today ? 0 : state.lastDay === previousDayKey(now) ? 1 : -1;
  const lit = gap < 0 ? 0 : Math.min(state.count, 7);
  return Array.from({ length: 7 }, (_, i) => {
    const daysAgo = 6 - i;
    return gap >= 0 && daysAgo >= gap && daysAgo < gap + lit;
  });
}
