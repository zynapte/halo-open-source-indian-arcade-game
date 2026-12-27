import type {
  AudioService,
  GameManifest,
  GameModule,
  GameResult,
  GameStorage,
  HapticsService,
  InputService,
  Logger,
  LivesMode,
  ReadonlyScoreService,
  RunRecords,
} from '@halo/game-sdk';

export type SessionState =
  'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'gameover' | 'error';

export interface SessionSnapshot {
  state: SessionState;
  score: number;
  lastResult: GameResult | null;
  isPersonalBest: boolean;
  savedStateAvailable: boolean;
  savedRunMode?: string;
  /** Lives mode of the run in progress (or the one a saved run will resume with). */
  livesMode: LivesMode;
  /** The run just ended and can be continued from a moment a few seconds earlier. */
  canRevive: boolean;
  errorMessage: string | null;
}

export interface SessionAudio extends AudioService {
  suspend?(): void;
  resumeContext?(): void;
}

/** Services already bound to one game and the active profile. */
export interface SessionServices {
  input: InputService & { dispose?: () => void };
  audio: SessionAudio;
  haptics: HapticsService;
  storage: GameStorage;
  scores: ReadonlyScoreService;
  records: RunRecords;
  profile: { id: string; nickname: string; avatar: string };
  logger: Logger;
  reduceMotion?: boolean;
}

export interface GameEntry {
  manifest: GameManifest;
  load: () => Promise<GameModule>;
}

export interface GameSessionDeps {
  entry: GameEntry;
  mode: string;
  /** Lives mode the player picked. Locked for the whole run; a saved run resumes with its own. */
  livesMode?: LivesMode;
  /** Level picked for a new run; ignored when resuming. */
  level?: number;
  services: SessionServices;
  root: HTMLElement;
  /** Force every run to use this seed (dev harness only). */
  fixedSeed?: string;
}
