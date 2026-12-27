import { newBlitz, type BlitzState } from './blitz';
import { generateBlitzLevel, generateDailyLevel, getUtcDateKey } from './levels';
import { buildRoom } from './room-generator';
import type { LevelDefinition } from './types';

export interface RunStart {
  level: LevelDefinition;
  /** Fresh Blitz clock and score, only for Blitz runs. */
  blitz?: BlitzState;
}

/** First room of a new run. Campaign runs start on `campaignLevel`, newly generated from the run's seed. */
export function startRun(mode: string, seed: string, campaignLevel: number): RunStart {
  if (mode === 'blitz') {
    const blitz = newBlitz(seed || String(Date.now()));
    return { level: generateBlitzLevel(1, blitz.seed), blitz };
  }
  if (mode === 'daily') return { level: generateDailyLevel(seed || getUtcDateKey()) };
  return { level: buildRoom(campaignLevel, seed).level };
}
