import { buildReverseLevel } from './generate';
import { CAMPAIGN_SPECS, type RoomTuple } from './campaign-specs';
import type { GameMode, LevelDef } from './types';

/** Room sizes and counts for the first 30 levels; later levels stay at the largest board a phone fits. */
const specFor = (level: number): RoomTuple =>
  CAMPAIGN_SPECS[level - 1] ?? [`Level ${level}`, 11, 9, 26, 6, 0.6, 0.95];

/** How many rounds of removing free arrows a level should take: its main difficulty measure. */
export const targetDepth = (level: number): number =>
  level <= 30
    ? Math.round(2 + ((level - 1) * 10) / 29)
    : Math.min(13, 12 + Math.floor((level - 30) / 20));

/** A new layout for every run seed, at the difficulty of the level. */
export function getCampaignLevel(level: number, seed = 'arrow-escape'): LevelDef {
  const n = Math.max(1, Math.floor(level));
  return buildReverseLevel(n, specFor(n), `${seed}:room-${n}`, targetDepth(n));
}

export function generateBlitzLevel(roomNumber: number, seed: string): LevelDef {
  const tier = Math.min(10, Math.floor((roomNumber - 1) / 2));
  const cols = 5 + Math.floor(tier / 4);
  const rows = cols + 1;
  const count = 6 + Math.round(tier * 1.2);
  const spec: RoomTuple = [
    `Blitz #${roomNumber}`,
    rows,
    cols,
    count,
    4 + Math.floor(tier / 4),
    Math.min(0.6, 0.3 + tier * 0.03),
    Math.min(0.92, 0.65 + tier * 0.03),
  ];
  return buildReverseLevel(roomNumber, spec, `${seed}-blitz-${roomNumber}`);
}

export function generateDailyLevel(seed: string): LevelDef {
  const utcDay = new Date().toISOString().slice(0, 10);
  const dailySeed = seed.trim().length > 0 ? seed : `daily-${utcDay}`;
  const spec: RoomTuple = [`Daily · ${utcDay}`, 9, 8, 18, 6, 0.55, 0.88];
  return buildReverseLevel(1, spec, dailySeed);
}

export function resolveLevelForMode(mode: GameMode, room: number, seed: string): LevelDef {
  if (mode === 'blitz') return generateBlitzLevel(room, seed);
  if (mode === 'daily') return generateDailyLevel(seed);
  return getCampaignLevel(room, seed);
}
