import { packRun, type SavedRun } from '@halo/game-utils';
import type { GameState } from './logic/types';

/** Saves the run without its passing effects: targets in the air are kept, splashes and texts are not. */
export function packNinjaRun(run: SavedRun<GameState>): SavedRun<GameState> {
  const state = {
    ...run.state,
    particles: [],
    splatters: [],
    floatingTexts: [],
    shakeMagnitude: 0,
  };
  return packRun({ ...run, state });
}
