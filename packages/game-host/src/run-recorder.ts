import type {
  GameResult,
  LivesMode,
  Logger,
  SavedRun,
  ScoreDirection,
  RunRecords,
} from '@halo/game-sdk';
import { boardIdFor } from '@halo/game-utils';

const PLAYS_STAT = 'plays';
const PLAY_MS_STAT = 'play_ms';

/** Writes everything the host persists about a run: score, stats, resumable state. */
export class RunRecorder {
  constructor(
    private readonly records: RunRecords,
    private readonly logger: Logger,
    private readonly direction: ScoreDirection,
  ) {}

  /**
   * Submit the score, bump stats, clear saved state. Resolves to whether it was a personal best.
   * Hardcore scores go to their own board (`mode.hardcore`); Relaxed runs are not ranked and never set a best.
   */
  async recordFinished(result: GameResult, livesMode: LivesMode = 'standard'): Promise<boolean> {
    try {
      const board = boardIdFor(result.mode, livesMode);
      const outcome = board ? await this.submit(result, board) : { isPersonalBest: false };
      await this.records.incrementStat(PLAYS_STAT, 1);
      await this.records.incrementStat(PLAY_MS_STAT, result.durationMs);
      await this.records.clearState();
      return outcome.isPersonalBest;
    } catch (error) {
      this.logger.error('Failed to record run', error);
      return false;
    }
  }

  private submit(result: GameResult, mode: string): ReturnType<RunRecords['submitScore']> {
    return this.records.submitScore({
      mode,
      score: result.score,
      seed: result.seed,
      durationMs: result.durationMs,
      direction: this.direction,
      metaJson: result.meta ? JSON.stringify(result.meta) : undefined,
    });
  }

  saveProgress(run: SavedRun): void {
    this.records.saveState(run).catch((error) => this.logger.error('Failed to save run', error));
  }
}
