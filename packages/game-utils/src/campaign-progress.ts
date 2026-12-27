import type { GameStorage } from '@halo/game-sdk';

/** Storage key for games whose levels are reached during a run. Storage is already per game. */
export const LADDER_KEY = 'levels_reached';

/**
 * Remembers how far a player got in a level-based game, so a new run starts on the first level
 * that is not completed yet instead of replaying cleared ones.
 */
export class CampaignProgress {
  private next = 1;
  private stars: Record<number, number> = {};

  constructor(
    private readonly storage: GameStorage,
    private readonly key: string,
    private readonly maxLevel: number,
  ) {}

  /** Progress for a ladder with no last level, already read from storage. */
  static async endless(storage: GameStorage, key: string): Promise<CampaignProgress> {
    const progress = new CampaignProgress(storage, key, Number.POSITIVE_INFINITY);
    await progress.load();
    return progress;
  }

  /** Read the saved progress. Safe to call without awaiting; `startLevel` updates once it resolves. */
  async load(): Promise<void> {
    await Promise.all([this.loadNext(), this.loadStars()]);
  }

  private async loadNext(): Promise<void> {
    try {
      const raw = await this.storage.get<number | { currentLevel?: number }>(this.key);
      // Older Water Sort saves are `{ currentLevel }` under the same key.
      const saved = typeof raw === 'object' && raw ? raw.currentLevel : raw;
      if (typeof saved === 'number' && Number.isFinite(saved))
        this.next = Math.max(1, Math.floor(saved));
    } catch {
      // Unreadable storage just means starting from the first level.
    }
  }

  private async loadStars(): Promise<void> {
    try {
      const saved = await this.storage.get<Record<string, number>>(this.starsKey);
      if (saved && typeof saved === 'object') this.acceptStars(saved);
    } catch {
      // No saved stars is fine.
    }
  }

  private acceptStars(saved: Record<string, number>): void {
    for (const [level, n] of Object.entries(saved)) {
      if (Number.isInteger(n) && n >= 1 && n <= 3) this.stars[Number(level)] = n;
    }
  }

  /** Stars live under their own key, so the level number keeps its original plain-number format. */
  private get starsKey(): string {
    return `${this.key}.stars`;
  }

  /** Best stars earned on a level (0 if none). */
  starsFor(level: number): number {
    return this.stars[level] ?? 0;
  }

  /** Record stars for a cleared level; only ever goes up. */
  recordStars(level: number, stars: 1 | 2 | 3): void {
    if (stars <= this.starsFor(level)) return;
    this.stars[level] = stars;
    void this.storage.set(this.starsKey, { ...this.stars }).catch(() => {});
  }

  /** Level a new run begins on: the first uncompleted one, or the last level once all are done. */
  get startLevel(): number {
    return Math.min(this.maxLevel, this.next);
  }

  /** Record that the player got to `level`, which means every level before it is cleared. */
  reach(level: number): void {
    this.complete(level - 1);
  }

  /** Record a cleared level. Progress only ever moves forward. */
  complete(level: number): void {
    const next = Math.min(this.maxLevel + 1, level + 1);
    if (next <= this.next) return;
    this.next = next;
    void this.storage.set(this.key, next).catch(() => {});
  }
}
