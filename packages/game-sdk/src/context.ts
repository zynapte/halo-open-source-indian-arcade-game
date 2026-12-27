import type {
  AudioService,
  HapticsService,
  InputService,
  GameStorage,
  ReadonlyScoreService,
  Rng,
  Logger,
  ThemeTokens,
} from './services';
import type { GameResult } from './game';

export interface Size {
  width: number;
  height: number;
  dpr: number;
}

/** Space (CSS px) the device UI may cover: notch, status bar, gesture bar. Keep important content inside it. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type Unsubscribe = () => void;

export interface GameContext {
  readonly root: HTMLElement;
  size(): Size;
  safeArea(): Insets;
  onResize(cb: (size: Size) => void): Unsubscribe;
  readonly input: InputService;
  readonly audio: AudioService;
  readonly haptics: HapticsService;
  readonly storage: GameStorage; // per game + profile key/value
  readonly scores: ReadonlyScoreService;
  readonly profile: { id: string; nickname: string; avatar: string };
  readonly theme: ThemeTokens;
  readonly rng: (seed: string) => Rng;
  readonly log: Logger;
  readonly report: {
    score(current: number): void; // live score for the shell HUD/accessibility
    gameOver(result: GameResult): void; // ends the run; host submits score & shows Game Over
  };
}
