import { getPlayerTier } from './gamification';
import { MASTERY_TIERS } from './gamification-data';

export type BadgeRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type BadgeKind = 'level' | 'mastery';

/** A collectible earned at a player level or a game's mastery level. `icon` is an icon key. */
export interface Badge {
  id: string;
  kind: BadgeKind;
  level: number;
  title: string;
  description: string;
  icon: string;
  color: string;
  rarity: BadgeRarity;
  /** Big moments (every 5th level, top mastery) get a fancier medal. */
  milestone: boolean;
  gameId?: string;
}

export const MAX_BADGE_LEVEL = 50;
const MILESTONE_EVERY = 5;
const TOP_MASTERY = 5;
const FALLBACK_TIER = { title: 'Novice', badge: 'shield', color: '#9A9AB0' };

const LEVEL_RARITY: readonly [number, BadgeRarity][] = [
  [40, 'legendary'],
  [30, 'epic'],
  [20, 'rare'],
  [10, 'uncommon'],
  [1, 'common'],
];

const MASTERY_RARITY: readonly BadgeRarity[] = ['common', 'common', 'uncommon', 'rare', 'epic'];

function levelRarity(level: number): BadgeRarity {
  return LEVEL_RARITY.find(([from]) => level >= from)?.[1] ?? 'common';
}

/** One badge per player level, from 1 up to MAX_BADGE_LEVEL. */
export function levelBadge(level: number): Badge {
  const lvl = Math.max(1, Math.min(MAX_BADGE_LEVEL, Math.floor(level)));
  const tier = getPlayerTier(lvl);
  return {
    id: `level:${lvl}`,
    kind: 'level',
    level: lvl,
    title: `${tier.name} ${lvl}`,
    description: `Reached player level ${lvl}`,
    icon: tier.badge,
    color: tier.color,
    rarity: levelRarity(lvl),
    milestone: lvl % MILESTONE_EVERY === 0,
  };
}

/** Badge for reaching `level` (1-5) of mastery in one game. */
export function masteryBadge(gameId: string, gameName: string, level: number): Badge {
  const lvl = Math.max(1, Math.min(TOP_MASTERY, Math.floor(level)));
  const tier = MASTERY_TIERS[lvl - 1] ?? FALLBACK_TIER;
  return {
    id: `mastery:${gameId}:${lvl}`,
    kind: 'mastery',
    level: lvl,
    title: `${gameName} ${tier.title}`,
    description: `Reached ${tier.title} mastery in ${gameName}`,
    icon: tier.badge,
    color: tier.color,
    rarity: MASTERY_RARITY[lvl - 1] ?? 'common',
    milestone: lvl === TOP_MASTERY,
    gameId,
  };
}

/** Every level badge, earned or not, in order. */
export function allLevelBadges(): Badge[] {
  return Array.from({ length: MAX_BADGE_LEVEL }, (_, i) => levelBadge(i + 1));
}

export function earnedLevelBadges(playerLevel: number): Badge[] {
  return allLevelBadges().filter((b) => b.level <= playerLevel);
}

export function masteryBadges(gameId: string, gameName: string): Badge[] {
  return Array.from({ length: TOP_MASTERY }, (_, i) => masteryBadge(gameId, gameName, i + 1));
}
