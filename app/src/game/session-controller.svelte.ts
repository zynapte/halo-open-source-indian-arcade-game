import { GameSession, type GameEntry, type SessionSnapshot } from '@halo/game-host';
import { createInputService } from '@halo/services';
import type { AppServices } from '@halo/game-sdk';
import { appProfile } from '../state/profile.svelte';
import { appSettings } from '../state/settings.svelte';
import { nav } from '../state/nav.svelte';
import { appLives } from '../state/lives.svelte';
import { appLivesMode } from '../state/lives-mode.svelte';
import { track } from '../telemetry/analytics';

const INITIAL_SNAPSHOT: SessionSnapshot = {
  state: 'idle',
  score: 0,
  lastResult: null,
  isPersonalBest: false,
  savedStateAvailable: false,
  savedRunMode: undefined,
  livesMode: 'standard',
  canRevive: false,
  errorMessage: null,
};

/** Owns one GameSession for the game screen and wires back/visibility to it. */
/** The app setting wins; "system" follows the device. */
function wantsReducedMotion(setting: 'system' | 'on' | 'off'): boolean {
  if (setting !== 'system') return setting === 'on';
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class SessionController {
  snapshot = $state<SessionSnapshot>(INITIAL_SNAPSHOT);
  confirmQuit = $state(false);
  settingsOpen = $state(false);
  /** Set when a new run was requested with no lives left; holds which call to replay. */
  pendingRun = $state<'start' | 'restart' | 'revive' | null>(null);
  private session: GameSession | null = null;

  constructor(
    private readonly entry: GameEntry,
    readonly mode: string,
    private readonly services: AppServices,
    private readonly level?: number,
  ) {}

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) this.session?.pause();
  };

  /** Back = pause while playing; back while paused asks before quitting. */
  private readonly onBack = (): boolean => {
    const { state } = this.snapshot;
    if (state === 'playing') this.session?.pause();
    else if (state === 'paused') this.confirmQuit = true;
    return state === 'playing' || state === 'paused';
  };

  async mount(root: HTMLElement): Promise<void> {
    this.session = this.createSession(root);
    this.session.subscribe((snapshot) => (this.snapshot = snapshot));
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    nav.setBackGuard(this.onBack);
    await this.session.open();
    if (!this.snapshot.savedStateAvailable) this.begin('start');
  }

  private createSession(root: HTMLElement): GameSession {
    const { manifest } = this.entry;
    const services = this.services;
    return new GameSession({
      entry: this.entry,
      mode: this.mode,
      level: this.level,
      livesMode: manifest.lives ? appLivesMode.modeFor(manifest.id, this.mode) : undefined,
      root,
      services: {
        input: createInputService(root),
        audio: services.audioService,
        haptics: services.hapticsService,
        storage: services.storageFactory(manifest.id),
        scores: services.scoresFactory(manifest.id, manifest.scoring.direction),
        records: services.recordsFactory(manifest.id),
        profile: appProfile.current,
        logger: services.logger,
        reduceMotion: wantsReducedMotion(appSettings.current.reduce_motion),
      },
    });
  }

  async dispose(): Promise<void> {
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    nav.setBackGuard(null);
    await this.session?.exit();
  }

  /** Pay one life for a fresh run, or park the request until the player earns one. */
  private begin(kind: 'start' | 'restart' | 'revive'): void {
    if (kind !== 'revive') this.pickLivesMode();
    // Debug-only games (sandbox) are free so dev work never hits the paywall.
    if (!this.entry.manifest.debugOnly && !appLives.consume(this.entry.manifest.id)) {
      this.pendingRun = kind;
      return;
    }
    this.pendingRun = null;
    if (kind === 'revive') {
      track('game_revive', { game_id: this.entry.manifest.id, mode: this.mode });
      this.session?.revive();
      return;
    }
    track('game_start', { game_id: this.entry.manifest.id, mode: this.mode });
    if (kind === 'start') this.session?.start({ resume: false });
    else this.session?.restart();
  }

  /** Hand the session the mode the player has picked now, for the run about to start. */
  private pickLivesMode(): void {
    const { manifest } = this.entry;
    if (manifest.lives) this.session?.setLivesMode(appLivesMode.modeFor(manifest.id, this.mode));
  }

  /** Resuming a saved run is free; a new run costs a life. */
  start = (resume: boolean): void => {
    if (resume) this.session?.start({ resume: true });
    else this.begin('start');
  };
  /** Continue the run that just ended from a few seconds earlier: costs a life (or an ad / coins when none is left). */
  revive = (): void => {
    if (this.snapshot.canRevive) this.begin('revive');
  };
  pause = (): void => this.session?.pause();
  resume = (): void => this.session?.resume();
  restart = (): void => this.begin(this.snapshot.state === 'ready' ? 'start' : 'restart');
  /** "New game" on the game-over screen: a fresh run that does not spend a life. */
  newGame = (): void => {
    this.pendingRun = null;
    this.pickLivesMode();
    track('game_start', { game_id: this.entry.manifest.id, mode: this.mode });
    this.session?.restart();
  };
  /** Lives were granted: replay the parked request. */
  livesGranted = (): void => {
    if (this.pendingRun) this.begin(this.pendingRun);
  };
  quit = (): void => {
    this.confirmQuit = false;
    nav.home();
  };
}

export function createSessionController(
  entry: GameEntry,
  mode: string,
  services: AppServices,
  level?: number,
): SessionController {
  return new SessionController(entry, mode, services, level);
}
