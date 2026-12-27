import type { GameContext, GameResult, GameManifest } from '@halo/game-sdk';
import { createRng } from '@halo/game-utils';
import { createThemeTokens } from './theme';
import { setMotionReduced } from '@halo/game-utils';
import type { SessionServices } from './types';
import type { Viewport } from './viewport';

export interface ReportHooks {
  score(value: number): void;
  gameOver(result: GameResult): void;
}

/** The only object a game ever sees: services already bound to this game and profile. */
export interface ContextParts {
  root: HTMLElement;
  manifest: GameManifest;
  services: SessionServices;
  viewport: Viewport;
  report: ReportHooks;
}

export function createGameContext({
  root,
  manifest,
  services,
  viewport,
  report,
}: ContextParts): GameContext {
  setMotionReduced(services.reduceMotion ?? false);
  return {
    root,
    size: viewport.size,
    safeArea: viewport.safeArea,
    onResize: viewport.onResize,
    input: services.input,
    audio: services.audio,
    haptics: services.haptics,
    storage: services.storage,
    scores: services.scores,
    profile: services.profile,
    theme: createThemeTokens(manifest.accent, services.reduceMotion ?? false),
    rng: createRng,
    log: services.logger,
    report,
  };
}
