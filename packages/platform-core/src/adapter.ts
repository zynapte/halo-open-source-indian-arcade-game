import type { HapticKind, ScoreDirection } from '@halo/game-sdk';

export type Unsub = () => void;

export interface PlatformScore {
  gameId: string;
  mode: string;
  /** The player's best for this mode, already stored in the save. */
  score: number;
  direction: ScoreDirection;
}

/** Everything a hosting platform has to provide. Optional members are skipped when absent. */
export interface PlatformAdapter {
  readonly id: string;
  /** Save blobs larger than this have their history dropped before writing. */
  readonly saveLimitBytes: number;
  /** Called first: initialise the SDK and tell the platform a loading screen is up. */
  init(): Promise<void>;
  /** Called once the game is loaded and about to be interactive. */
  ready(): Promise<void>;
  loadSave(gameId: string): Promise<string>;
  writeSave(gameId: string, data: string): Promise<void>;
  onPause(cb: () => void): Unsub;
  onResume(cb: () => void): Unsub;
  isAudioEnabled(): boolean;
  onAudioEnabledChange(cb: (enabled: boolean) => void): Unsub;
  haptic?(kind: HapticKind): void;
  /** Only called for "higher is better" games, after the best score is saved. */
  submitScore?(score: PlatformScore): Promise<void>;
  logError(): void;
}

export const noop = (): void => {};

/** Browser storage used when the platform SDK is missing (local preview). */
export function localLoad(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

export function localSave(key: string, data: string): void {
  try {
    localStorage.setItem(key, data);
  } catch {
    // Storage can be blocked; progress is then simply not kept.
  }
}
