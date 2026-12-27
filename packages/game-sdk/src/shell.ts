import type {
  AudioService,
  EntitlementService,
  GameStorage,
  HapticsService,
  Logger,
  ProfileService,
  ReadonlyScoreService,
  SettingsService,
  P2PService,
  ShareService,
} from './services';
import type { LeaderboardService } from './leaderboard';

export type ScoreDirection = 'higher' | 'lower';

export interface ScoreSubmission {
  mode: string;
  score: number;
  seed: string;
  durationMs: number;
  direction: ScoreDirection;
  metaJson?: string;
}

export interface ScoreOutcome {
  id: number;
  isPersonalBest: boolean;
  previousBest: number | null;
}

export interface SavedRun {
  mode: string;
  seed: string;
  stateJson: string;
}

/** Everything the host records for one game and the active profile. Games never see this. */
export interface RunRecords {
  submitScore(submission: ScoreSubmission): Promise<ScoreOutcome>;
  incrementStat(key: string, by: number): Promise<void>;
  saveState(run: SavedRun): Promise<void>;
  loadState(): Promise<SavedRun | null>;
  clearState(): Promise<void>;
}

/** Audio with the lifecycle hooks only the shell may call. */
export interface ManagedAudio extends AudioService {
  unlock(): void;
  suspend(): void;
  resumeContext(): void;
  updateVolumes(): void;
}

/** The full set of services the shell builds once at boot (Tauri or mock). */
export interface AppServices {
  profileService: ProfileService;
  settingsService: SettingsService;
  leaderboardService: LeaderboardService;
  entitlementService: EntitlementService;
  shareService: ShareService;
  p2pService: P2PService;
  hapticsService: HapticsService;
  audioService: ManagedAudio;
  logger: Logger;
  storageFactory(gameId: string): GameStorage;
  scoresFactory(gameId: string, direction: ScoreDirection): ReadonlyScoreService;
  recordsFactory(gameId: string): RunRecords;
  resetAll(): Promise<void>;
}
