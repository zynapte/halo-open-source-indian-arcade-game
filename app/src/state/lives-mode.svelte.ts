import type { AppServices, GameManifest, GameResult, GameStorage, LivesMode } from '@halo/game-sdk';
import {
  MODE_RULES,
  availableModes,
  declineOffer,
  initialAttempts,
  isLivesMode,
  recordAttempt,
  shouldOfferRelaxed,
  unlockRelaxed,
  type AttemptState,
} from '@halo/game-utils';

const STORAGE_KEY = 'run-rules';

interface Persisted {
  modes: Record<string, LivesMode>;
  attempts: Record<string, AttemptState>;
}

let state = $state<Persisted>({ modes: {}, attempts: {} });
let storageRef: GameStorage | null = null;

function persist(): void {
  void storageRef?.set(STORAGE_KEY, $state.snapshot(state)).catch(() => {});
}

const attemptsOf = (gameId: string): AttemptState => state.attempts[gameId] ?? initialAttempts();

/** The player's lives mode for each game (and the Relaxed offer's attempt counts), kept across launches. */
export const appLivesMode = {
  async init(services: AppServices): Promise<void> {
    storageRef = services.storageFactory('__run-rules__');
    try {
      const saved = await storageRef.get<Persisted>(STORAGE_KEY);
      if (saved && typeof saved === 'object') {
        state = { modes: saved.modes ?? {}, attempts: saved.attempts ?? {} };
      }
    } catch {
      // Unreadable storage just means Standard everywhere.
    }
  },

  /** Modes the picker shows for this game: Relaxed only once it has been offered and accepted. */
  available(gameId: string): LivesMode[] {
    return availableModes(attemptsOf(gameId));
  },

  /** The mode a run of this game starts in. A mode that is not allowed here (Relaxed, or Relaxed in Daily) is Standard. */
  modeFor(gameId: string, gameMode?: string): LivesMode {
    const saved = state.modes[gameId];
    if (!isLivesMode(saved)) return 'standard';
    if (!this.available(gameId).includes(saved)) return 'standard';
    if (gameMode === 'daily' && !MODE_RULES[saved].daily) return 'standard';
    return saved;
  },

  set(gameId: string, mode: LivesMode): void {
    state.modes = { ...state.modes, [gameId]: mode };
    persist();
  },

  /** A level attempt ended. Returns true when the "Switch to Relaxed?" offer should show now. */
  recordAttempt(gameId: string, level: number, cleared: boolean): boolean {
    const next = recordAttempt(attemptsOf(gameId), level, cleared);
    state.attempts = { ...state.attempts, [gameId]: next };
    persist();
    return shouldOfferRelaxed(next, level);
  },

  /**
   * A run ended: count it as an attempt. Returns the level to offer Relaxed for, if any.
   */
  noteResult(gameId: string, lives: GameManifest['lives'], res: GameResult): number | undefined {
    if (!lives || (lives.modes && !lives.modes.includes(res.mode))) return undefined;
    // Endless games have no levels: all their runs count as attempts on one "level", 0.
    const level = res.level ?? 0;
    return this.recordAttempt(gameId, level, res.cleared === true) ? level : undefined;
  },

  /** The player said "not now": the offer snoozes, so it is not repeated every few runs. */
  declineRelaxed(gameId: string, level: number): void {
    state.attempts = {
      ...state.attempts,
      [gameId]: declineOffer(attemptsOf(gameId), level),
    };
    persist();
  },

  /** The player accepted the offer: Relaxed stays available for this game and is selected now. */
  acceptRelaxed(gameId: string): void {
    state.attempts = { ...state.attempts, [gameId]: unlockRelaxed(attemptsOf(gameId)) };
    state.modes = { ...state.modes, [gameId]: 'relaxed' };
    persist();
  },
};
