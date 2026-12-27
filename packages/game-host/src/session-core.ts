import type { Game, Unsubscribe } from '@halo/game-sdk';
import { SnapshotFeed } from './session-helpers';
import type { SessionServices, SessionSnapshot, SessionState } from './types';

/** State, error handling and subscribers shared by every session: `GameSession` adds the run itself. */
export abstract class SessionCore {
  protected current: SessionState = 'idle';
  protected errorMessage: string | null = null;
  protected game: Game | null = null;
  protected readonly feed = new SnapshotFeed(() => this.snapshot());
  protected abstract readonly services: SessionServices;

  protected abstract snapshot(): SessionSnapshot;

  get state(): SessionState {
    return this.current;
  }

  subscribe(listener: (snapshot: SessionSnapshot) => void): Unsubscribe {
    return this.feed.subscribe(listener);
  }

  /** Run a call into the game; any throw becomes the error state instead of propagating. */
  protected guard(work: () => void): void {
    try {
      work();
    } catch (error) {
      this.fail(error);
    }
  }

  fail(error: unknown): void {
    if (this.current === 'error' || this.current === 'idle') return;
    this.errorMessage = error instanceof Error ? error.message : String(error);
    this.services.logger.error(`GameSession error: ${this.errorMessage}`, error);
    this.destroyGame();
    this.transition('error');
  }

  protected destroyGame(): void {
    try {
      this.game?.destroy();
    } catch (error) {
      this.services.logger.warn('Game destroy threw', error);
    }
    this.game = null;
  }

  protected transition(next: SessionState): void {
    this.current = next;
    this.feed.notify();
  }
}
