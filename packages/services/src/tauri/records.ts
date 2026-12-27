import type {
  GameStorage,
  Profile,
  ReadonlyScoreService,
  RunRecords,
  ScoreDirection,
} from '@halo/game-sdk';
import {
  kvGet,
  kvRemove,
  kvSet,
  scoreBest,
  scoreHistory,
  scoreSubmit,
  stateClear,
  stateLoad,
  stateSave,
  statsIncrement,
} from './commands';

type ActiveProfile = () => Profile;

export function createGameStorage(activeProfile: ActiveProfile, gameId: string): GameStorage {
  return {
    async get<T>(key: string): Promise<T | null> {
      const raw = await kvGet(activeProfile().id, gameId, key);
      return raw === null ? null : (JSON.parse(raw) as T);
    },
    async set<T>(key: string, value: T): Promise<void> {
      await kvSet(activeProfile().id, gameId, key, JSON.stringify(value));
    },
    remove: (key) => kvRemove(activeProfile().id, gameId, key),
  };
}

export function createReadonlyScores(
  activeProfile: ActiveProfile,
  gameId: string,
  direction: ScoreDirection,
): ReadonlyScoreService {
  return {
    best: (mode) => scoreBest(activeProfile().id, gameId, mode, direction),
    async history(mode, limit) {
      const rows = await scoreHistory(activeProfile().id, gameId, mode, limit);
      return rows.map(({ score, durationMs, createdAt, seed }) => ({
        score,
        durationMs,
        createdAt,
        seed,
      }));
    },
  };
}

export function createRunRecords(activeProfile: ActiveProfile, gameId: string): RunRecords {
  return {
    submitScore: (submission) =>
      scoreSubmit({ profileId: activeProfile().id, gameId, ...submission }),
    async incrementStat(key, by) {
      await statsIncrement(activeProfile().id, gameId, key, by);
    },
    saveState: (run) => stateSave({ profileId: activeProfile().id, gameId, ...run }),
    async loadState() {
      const saved = await stateLoad(activeProfile().id, gameId);
      return saved && { mode: saved.mode, seed: saved.seed, stateJson: saved.stateJson };
    },
    clearState: () => stateClear(activeProfile().id, gameId),
  };
}
