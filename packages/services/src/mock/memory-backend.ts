import type {
  Profile,
  SavedRun,
  ScoreDirection,
  ScoreOutcome,
  ScoreSubmission,
  TopRow,
  CentralRow,
} from '@halo/game-sdk';

export interface StoredScore extends ScoreSubmission {
  id: number;
  profileId: string;
  gameId: string;
  createdAt: number;
}

export function isBetterScore(direction: ScoreDirection, candidate: number, best: number): boolean {
  return direction === 'lower' ? candidate < best : candidate > best;
}

/** In-memory twin of the Rust database: same rules, no persistence. */
export class MemoryBackend {
  readonly profiles: Profile[] = [];
  private readonly scores: StoredScore[] = [];
  private readonly keyValues = new Map<string, string>();
  private readonly states = new Map<string, SavedRun>();
  private readonly stats = new Map<string, number>();
  private nextScoreId = 1;

  addProfile(nickname: string, avatar: string): Profile {
    const profile: Profile = {
      id: `mock-profile-${this.profiles.length + 1}-${Date.now()}`,
      nickname,
      avatar,
      createdAt: Date.now(),
    };
    this.profiles.push(profile);
    return profile;
  }

  removeProfile(id: string): void {
    if (this.profiles.length <= 1) throw new Error('Cannot delete the last remaining profile');
    const index = this.profiles.findIndex((profile) => profile.id === id);
    if (index === -1) return;
    this.profiles.splice(index, 1);
    this.dropOwnedBy(id);
  }

  private dropOwnedBy(profileId: string): void {
    const owned = (key: string): boolean => key.startsWith(`${profileId}:`);
    for (const map of [this.keyValues, this.states, this.stats]) {
      [...map.keys()].filter(owned).forEach((key) => map.delete(key));
    }
    for (let i = this.scores.length - 1; i >= 0; i--) {
      if (this.scores[i]?.profileId === profileId) this.scores.splice(i, 1);
    }
  }

  private matching(profileId: string, gameId: string, mode: string): StoredScore[] {
    return this.scores.filter(
      (s) => s.profileId === profileId && s.gameId === gameId && s.mode === mode,
    );
  }

  best(profileId: string, gameId: string, mode: string, direction: ScoreDirection): number | null {
    const values = this.matching(profileId, gameId, mode).map((s) => s.score);
    if (values.length === 0) return null;
    return direction === 'lower' ? Math.min(...values) : Math.max(...values);
  }

  history(profileId: string, gameId: string, mode: string, limit: number): StoredScore[] {
    return this.matching(profileId, gameId, mode).slice(-limit).reverse();
  }

  submit(profileId: string, gameId: string, submission: ScoreSubmission): ScoreOutcome {
    const previousBest = this.best(profileId, gameId, submission.mode, submission.direction);
    const id = this.nextScoreId++;
    this.scores.push({ ...submission, id, profileId, gameId, createdAt: Date.now() });
    const isPersonalBest =
      previousBest === null || isBetterScore(submission.direction, submission.score, previousBest);
    return { id, isPersonalBest, previousBest };
  }

  /** Each player's best run for a game and mode, best first. */
  top(gameId: string, mode: string, direction: ScoreDirection, limit: number): TopRow[] {
    const sign = direction === 'lower' ? 1 : -1;
    const bestByPlayer = new Map<string, StoredScore>();
    for (const s of this.scores.filter((item) => item.gameId === gameId && item.mode === mode)) {
      const kept = bestByPlayer.get(s.profileId);
      if (!kept || isBetterScore(direction, s.score, kept.score)) bestByPlayer.set(s.profileId, s);
    }
    return [...bestByPlayer.values()]
      .sort((a, b) => sign * (a.score - b.score) || a.createdAt - b.createdAt)
      .slice(0, limit)
      .map((s) => {
        const owner = this.profiles.find((p) => p.id === s.profileId);
        return {
          profileId: s.profileId,
          score: s.score,
          nickname: owner?.nickname ?? 'Unknown',
          avatar: owner?.avatar ?? 'av-05',
          createdAt: s.createdAt,
        };
      });
  }

  /** Everyone with XP, highest first (the totals live in the `__halo__` stats). */
  central(limit: number): CentralRow[] {
    return this.profiles
      .map((p) => ({
        profileId: p.id,
        nickname: p.nickname,
        avatar: p.avatar,
        xp: this.stats.get(`${p.id}:__halo__:xp`) ?? 0,
        runs: this.stats.get(`${p.id}:__halo__:runs`) ?? 0,
      }))
      .filter((row) => row.xp > 0)
      .sort((a, b) => b.xp - a.xp)
      .slice(0, limit);
  }

  getValue(profileId: string, gameId: string, key: string): string | null {
    return this.keyValues.get(`${profileId}:${gameId}:${key}`) ?? null;
  }

  setValue(profileId: string, gameId: string, key: string, value: string): void {
    this.keyValues.set(`${profileId}:${gameId}:${key}`, value);
  }

  removeValue(profileId: string, gameId: string, key: string): void {
    this.keyValues.delete(`${profileId}:${gameId}:${key}`);
  }

  saveState(profileId: string, gameId: string, run: SavedRun): void {
    this.states.set(`${profileId}:${gameId}`, run);
  }

  loadState(profileId: string, gameId: string): SavedRun | null {
    return this.states.get(`${profileId}:${gameId}`) ?? null;
  }

  clearState(profileId: string, gameId: string): void {
    this.states.delete(`${profileId}:${gameId}`);
  }

  incrementStat(profileId: string, gameId: string, key: string, by: number): number {
    const fullKey = `${profileId}:${gameId}:${key}`;
    const next = (this.stats.get(fullKey) ?? 0) + by;
    this.stats.set(fullKey, next);
    return next;
  }

  reset(): void {
    this.profiles.length = 0;
    this.scores.length = 0;
    [this.keyValues, this.states, this.stats].forEach((map) => map.clear());
  }
}
