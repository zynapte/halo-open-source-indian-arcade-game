import { TIER_1_LEVELS } from './levels-tier1';
import { TIER_2_LEVELS } from './levels-tier2';
import { TIER_3_LEVELS } from './levels-tier3';
import { TIER_4_LEVELS } from './levels-tier4';
import { generateBlitzLevel, generateDailyLevel, getUtcDateKey } from './levels-generator';
import type { LevelDefinition } from './types';

export const CAMPAIGN_LEVELS: LevelDefinition[] = [
  ...TIER_1_LEVELS,
  ...TIER_2_LEVELS,
  ...TIER_3_LEVELS,
  ...TIER_4_LEVELS,
];

export function getCampaignLevel(levelNumber: number): LevelDefinition {
  const clamped = Math.max(1, Math.min(CAMPAIGN_LEVELS.length, levelNumber));
  const lvl = CAMPAIGN_LEVELS[clamped - 1];
  if (!lvl) {
    throw new Error(`Level ${levelNumber} not found`);
  }
  return lvl;
}

export { generateBlitzLevel, generateDailyLevel, getUtcDateKey };
