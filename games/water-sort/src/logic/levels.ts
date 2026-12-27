import type { LevelConfig } from './types';

/** Configuration for any level. Colours stop at 10 (the palette) and mixing stops growing around level 55. */
export function getLevelConfig(level: number): LevelConfig {
  const safeLevel = Math.max(1, Math.floor(level));
  let colors = 3;
  let shuffleSteps = 12;

  if (safeLevel <= 3) {
    colors = 3;
    shuffleSteps = 10 + safeLevel * 3;
  } else if (safeLevel <= 8) {
    colors = 4;
    shuffleSteps = 18 + safeLevel * 2;
  } else if (safeLevel <= 15) {
    colors = 5;
    shuffleSteps = 28 + safeLevel * 2;
  } else if (safeLevel <= 25) {
    colors = 6;
    shuffleSteps = 40 + safeLevel * 2;
  } else if (safeLevel <= 35) {
    colors = 7;
    shuffleSteps = 55 + safeLevel * 2;
  } else if (safeLevel <= 45) {
    colors = 8;
    shuffleSteps = 70 + safeLevel * 2;
  } else {
    colors = Math.min(10, 9 + (safeLevel - 46));
    shuffleSteps = Math.min(200, 90 + safeLevel * 2);
  }

  return {
    id: safeLevel,
    colors,
    emptyTubes: 2,
    shuffleSteps,
  };
}
