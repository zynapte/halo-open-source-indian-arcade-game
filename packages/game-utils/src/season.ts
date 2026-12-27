/**
 * Seasonal challenges: bigger goals that last a calendar month. Completing one pays coins and wheel spins.
 * Pure rules only; the app stores the state and feeds in finished runs.
 */

export type SeasonMetric = 'runs' | 'xp' | 'games' | 'pb' | 'daily';

export interface SeasonChallenge {
  id: SeasonMetric;
  target: number;
  /** Wheel spins paid when claimed. */
  spins: number;
  coins: number;
}

export const SEASON_CHALLENGES: readonly SeasonChallenge[] = [
  { id: 'runs', target: 40, spins: 1, coins: 30 },
  { id: 'games', target: 8, spins: 1, coins: 30 },
  { id: 'pb', target: 5, spins: 2, coins: 60 },
  { id: 'xp', target: 3000, spins: 2, coins: 60 },
  { id: 'daily', target: 7, spins: 3, coins: 100 },
];

export interface SeasonState {
  /** "2026-11": the month this state belongs to. */
  key: string;
  progress: Record<string, number>;
  /** Distinct games played this season (the `games` challenge counts them). */
  games: string[];
  claimed: string[];
}

export function seasonKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const freshSeason = (key: string): SeasonState => ({
  key,
  progress: {},
  games: [],
  claimed: [],
});

/** The state for the season that is running at `now`; a new month starts from zero. */
export function seasonAt(state: SeasonState | null, now: number): SeasonState {
  const key = seasonKey(now);
  return state && state.key === key ? state : freshSeason(key);
}

export interface SeasonRun {
  gameId: string;
  /** XP the run earned. */
  xp: number;
  isPersonalBest: boolean;
}

const bump = (state: SeasonState, id: SeasonMetric, by: number): SeasonState => ({
  ...state,
  progress: { ...state.progress, [id]: (state.progress[id] ?? 0) + by },
});

/** Count a finished run toward the season. */
export function applySeasonRun(state: SeasonState, run: SeasonRun): SeasonState {
  let next = bump(state, 'runs', 1);
  next = bump(next, 'xp', Math.max(0, run.xp));
  if (run.isPersonalBest) next = bump(next, 'pb', 1);
  if (!next.games.includes(run.gameId)) {
    next = {
      ...next,
      games: [...next.games, run.gameId],
      progress: { ...next.progress, games: next.games.length + 1 },
    };
  }
  return next;
}

/** A day on which every daily challenge was finished. */
export const applySeasonDaily = (state: SeasonState): SeasonState => bump(state, 'daily', 1);

export const seasonProgress = (state: SeasonState, c: SeasonChallenge): number =>
  Math.min(c.target, state.progress[c.id] ?? 0);

export const isSeasonDone = (state: SeasonState, c: SeasonChallenge): boolean =>
  (state.progress[c.id] ?? 0) >= c.target;

export const canClaimSeason = (state: SeasonState, c: SeasonChallenge): boolean =>
  isSeasonDone(state, c) && !state.claimed.includes(c.id);
