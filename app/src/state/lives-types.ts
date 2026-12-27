import {
  EMPTY_AD_LEDGER,
  EMPTY_STREAK,
  type AdLedger,
  type ChallengeBoard,
  type LivesConfig,
  type LivesState,
  type StreakState,
} from '@halo/game-utils';

export interface Persisted {
  games: Record<string, LivesState>;
  streak: StreakState;
  ads: AdLedger;
  board: ChallengeBoard | null;
  /** Player level, last seen: it sizes every game's lives cap. Kept in sync by gamification. */
  level: number;
  /** Day key of the last time the daily-streak screen was shown. */
  streakSeenDay: string;
  /** An unlimited-lives pack runs until this time (0 = none). */
  unlimitedUntil: number;
}

export interface LivesView {
  lives: number;
  config: LivesConfig;
  nextInMs: number | null;
  isFull: boolean;
  /** The welcome week or a bought pack: runs cost nothing. */
  unlimited: boolean;
  /** Time left of the unlimited week (0 once over). */
  trialMsLeft: number;
  /** Time left of a bought unlimited-lives pack (0 = none). */
  packLeftMs: number;
}

export const STORAGE_KEY = 'lives';

/** Every game shares one pool of lives under this key. */
export const POOL = '*';

export function fresh(): Persisted {
  return {
    games: {},
    streak: EMPTY_STREAK,
    ads: EMPTY_AD_LEDGER,
    board: null,
    level: 1,
    streakSeenDay: '',
    unlimitedUntil: 0,
  };
}
