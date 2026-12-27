import type { Game, GameResult, LivesMode, SavedRun, Unsubscribe } from '@halo/game-sdk';
import { unpackSavedMode } from './run-seed';
import type { SessionServices, SessionSnapshot, SessionState } from './types';

/** Errors thrown inside a game's own timers and frames never reach the session, so listen globally. */
export function watchUncaughtErrors(onError: (error: unknown) => void): (() => void) | null {
  if (typeof window === 'undefined') return null;
  const handler = (event: ErrorEvent): void => onError(event.error ?? event.message);
  window.addEventListener('error', handler);
  return () => window.removeEventListener('error', handler);
}

/** The game's saved-run record, or null when it has nothing to save. */
export function runSnapshot(
  game: Game | null,
  run: { mode: string; seed: string },
): SavedRun | null {
  const snapshot = game?.serialize?.();
  if (snapshot === null || snapshot === undefined) return null;
  return { ...run, stateJson: JSON.stringify(snapshot) };
}

export function makeSnapshot(
  now: {
    state: SessionState;
    score: number;
    lastResult: GameResult | null;
    personalBest: boolean;
    errorMessage: string | null;
    livesMode: LivesMode;
  },
  saved: SavedRun | null,
  hasRevivePoint: boolean,
): SessionSnapshot {
  return {
    state: now.state,
    score: now.score,
    lastResult: now.lastResult,
    isPersonalBest: now.personalBest,
    savedStateAvailable: saved !== null,
    savedRunMode: saved ? unpackSavedMode(saved.mode).mode : undefined,
    livesMode: now.livesMode,
    canRevive: now.state === 'gameover' && hasRevivePoint,
    errorMessage: now.errorMessage,
  };
}

/** Hands the latest snapshot to everyone who subscribed. */
export class SnapshotFeed {
  private readonly listeners = new Set<(snapshot: SessionSnapshot) => void>();

  constructor(private readonly read: () => SessionSnapshot) {}

  subscribe(listener: (snapshot: SessionSnapshot) => void): Unsubscribe {
    this.listeners.add(listener);
    listener(this.read());
    return () => this.listeners.delete(listener);
  }

  notify(): void {
    const snapshot = this.read();
    this.listeners.forEach((listener) => listener(snapshot));
  }

  clear(): void {
    this.listeners.clear();
  }
}

/** Stop input and sound when the run is left. */
export function releaseServices(services: SessionServices): void {
  services.input.dispose?.();
  services.audio.stopAll();
  services.audio.resumeContext?.();
}
