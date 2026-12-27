import type { WaterSortGameLogic } from '../logic/game';
import type { HudModel } from './hud';
import type { TubeEffects } from './tube-effects';

export interface HudSource {
  readonly logic: WaterSortGameLogic;
  readonly mode: string;
  readonly blitzUndos: number;
  readonly timeLeftMs: number | null;
  readonly pouring: boolean;
  readonly effects: TubeEffects;
}

export function buildHud(src: HudSource): HudModel {
  const { logic, effects } = src;
  const undosLeft = src.mode === 'blitz' ? src.blitzUndos : null;
  return {
    mode: src.mode,
    level: logic.level,
    moves: logic.moves,
    score: logic.score,
    undosLeft,
    canUndo: (undosLeft === null || undosLeft > 0) && logic.history.length > 0 && !src.pouring,
    timeLeftMs: src.timeLeftMs,
    won: logic.won,
    progress: effects.progress,
    winT: effects.winT,
    time: effects.time,
  };
}
