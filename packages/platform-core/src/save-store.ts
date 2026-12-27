import type { SavedRun, ScoreDirection, ScoreOutcome, ScoreSubmission } from '@halo/game-sdk';
import type { PlatformAdapter } from './adapter';

const SAVE_DELAY_MS = 1000;
const MAX_HISTORY = 20;

export interface HistoryRow {
  score: number;
  durationMs: number;
  createdAt: number;
  seed: string;
}

interface SaveBlob {
  version: 1;
  kv: Record<string, string>;
  stats: Record<string, number>;
  best: Record<string, number>;
  history: Record<string, HistoryRow[]>;
  run: SavedRun | null;
}

const empty = (): SaveBlob => ({ version: 1, kv: {}, stats: {}, best: {}, history: {}, run: null });

/** All progress for one game, in a single JSON blob saved through the Playables SDK. */
export class SaveStore {
  private data: SaveBlob = empty();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private loaded = false;

  constructor(
    private readonly gameId: string,
    private readonly adapter: PlatformAdapter,
  ) {}

  /** Must finish before the first save: some SDKs reject saves that were not preceded by a load. */
  async load(): Promise<void> {
    try {
      const raw = await this.adapter.loadSave(this.gameId);
      const parsed = raw ? (JSON.parse(raw) as Partial<SaveBlob>) : {};
      this.data = { ...empty(), ...parsed, version: 1 };
    } catch {
      this.data = empty();
    }
    this.loaded = true;
  }

  getValue(key: string): string | null {
    return this.data.kv[key] ?? null;
  }

  setValue(key: string, value: string): void {
    this.data.kv[key] = value;
    this.schedule();
  }

  removeValue(key: string): void {
    delete this.data.kv[key];
    this.schedule();
  }

  incrementStat(key: string, by: number): void {
    this.data.stats[key] = (this.data.stats[key] ?? 0) + by;
    this.schedule();
  }

  best(mode: string): number | null {
    return this.data.best[mode] ?? null;
  }

  history(mode: string, limit: number): HistoryRow[] {
    return (this.data.history[mode] ?? []).slice(0, limit);
  }

  submit(submission: ScoreSubmission): ScoreOutcome {
    const { mode, score, direction } = submission;
    const previousBest = this.best(mode);
    const better = (a: number, b: number, d: ScoreDirection): boolean =>
      d === 'lower' ? a < b : a > b;
    const isPersonalBest = previousBest === null || better(score, previousBest, direction);
    if (isPersonalBest) this.data.best[mode] = score;
    const rows = this.data.history[mode] ?? [];
    rows.unshift({
      score,
      durationMs: submission.durationMs,
      createdAt: Date.now(),
      seed: submission.seed,
    });
    this.data.history[mode] = rows.slice(0, MAX_HISTORY);
    this.schedule();
    return { id: Date.now(), isPersonalBest, previousBest };
  }

  saveRun(run: SavedRun): void {
    this.data.run = run;
    this.schedule();
  }

  loadRun(): SavedRun | null {
    return this.data.run;
  }

  clearRun(): void {
    this.data.run = null;
    this.schedule();
  }

  private schedule(): void {
    if (!this.loaded || this.timer !== null) return;
    this.timer = setTimeout(() => void this.flush(), SAVE_DELAY_MS);
  }

  /** Write now. Call on pause: the host evicts the game shortly afterwards. */
  async flush(): Promise<void> {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    if (!this.loaded) return;
    let text = JSON.stringify(this.data);
    if (text.length > this.adapter.saveLimitBytes) {
      this.data.history = {};
      text = JSON.stringify(this.data);
    }
    try {
      await this.adapter.writeSave(this.gameId, text);
    } catch {
      this.adapter.logError();
    }
  }
}
