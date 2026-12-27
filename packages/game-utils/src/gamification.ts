import {
  DEFAULT_THRESHOLDS,
  GAME_THRESHOLDS,
  MASTERY_TIERS,
  PLAY_REQUIREMENTS,
  type MasteryTier,
  type PlayerTier,
  type ScoreThresholds,
} from './gamification-data';
import { MODE_RULES } from './run-rules';
import type { LivesMode } from '@halo/game-sdk';

export * from './gamification-data';

export interface XpBreakdown {
  baseXp: number;
  timeXp: number;
  pbBonus: number;
  dailyBonus: number;
  totalXp: number;
}

export interface LevelProgress {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
  tier: PlayerTier;
}

export interface GameMasteryProgress {
  level: number;
  title: string;
  badge: string;
  color: string;
  plays: number;
  bestScore: number;
  nextThreshold: number;
  progress: number;
}

export interface InRunLevel {
  level: number;
  title: string;
  badge: string;
  color: string;
  currentFloor: number;
  nextThreshold: number;
  progress: number;
  pointsToNext: number;
}

export interface RunInput {
  gameId: string;
  score: number;
  durationMs: number;
  isPersonalBest: boolean;
  isDaily: boolean;
  /** Lives mode of the run (default standard): scales the XP. */
  livesMode?: LivesMode;
}

const BASE_XP_PER_LEVEL = 200;
const XP_INCREMENT = 100;

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  const n = level - 1;
  return (n * (2 * BASE_XP_PER_LEVEL + (n - 1) * XP_INCREMENT)) / 2;
}

export function getPlayerTier(level: number): PlayerTier {
  if (level >= 50) return { name: 'Legend', color: '#00F0FF', badge: 'star' };
  if (level >= 40) return { name: 'Grandmaster', color: '#FF4D6D', badge: 'trophy' };
  if (level >= 30) return { name: 'Master', color: '#FFC857', badge: 'crown' };
  if (level >= 20) return { name: 'Expert', color: '#7C5CFF', badge: 'flame' };
  if (level >= 10) return { name: 'Challenger', color: '#00E5A8', badge: 'zap' };
  if (level >= 5) return { name: 'Apprentice', color: '#2EE59D', badge: 'swords' };
  return { name: 'Novice', color: '#9A9AB0', badge: 'shield' };
}

export function calculateLevelProgress(totalXp: number): LevelProgress {
  let level = 1;
  while (totalXp >= xpForLevel(level + 1)) {
    level += 1;
  }
  const levelStart = xpForLevel(level);
  const nextStart = xpForLevel(level + 1);
  const currentLevelXp = Math.max(0, totalXp - levelStart);
  const needed = nextStart - levelStart;
  const progress = Math.min(1, currentLevelXp / needed);

  return {
    level,
    currentLevelXp,
    nextLevelXp: needed,
    progress,
    tier: getPlayerTier(level),
  };
}

export function calculateRunXp(input: RunInput): XpBreakdown {
  const safeScore = Math.max(0, input.score);
  const baseXp = Math.min(250, Math.max(30, Math.floor(Math.sqrt(safeScore) * 4) + 20));
  const safeMs = Math.max(0, input.durationMs);
  const timeXp = Math.min(100, Math.floor(safeMs / 2000));
  const pbBonus = input.isPersonalBest ? 75 : 0;
  const dailyBonus = input.isDaily ? 100 : 0;

  const mult = MODE_RULES[input.livesMode ?? 'standard'].xpMult;

  return {
    baseXp,
    timeXp,
    pbBonus,
    dailyBonus,
    totalXp: Math.round((baseXp + timeXp + pbBonus + dailyBonus) * mult),
  };
}

/** Playing often unlocks Bronze and Silver only; Gold and Diamond need the score. */
const MAX_PLAY_UNLOCK = 3;

function determineMasteryLevel(plays: number, bestScore: number, t: ScoreThresholds): number {
  for (let lvl = 5; lvl >= 2; lvl -= 1) {
    const playReq = PLAY_REQUIREMENTS[lvl - 1] ?? 0;
    const scoreReq = t[lvl - 1] ?? 0;
    const byPlays = lvl <= MAX_PLAY_UNLOCK && plays >= playReq;
    if (byPlays || bestScore >= scoreReq) return lvl;
  }
  return 1;
}

export function calculateGameMastery(
  gameId: string,
  plays: number,
  bestScore: number,
): GameMasteryProgress {
  const t = GAME_THRESHOLDS[gameId] ?? DEFAULT_THRESHOLDS;
  const level = determineMasteryLevel(plays, bestScore, t);
  const currentTier = MASTERY_TIERS[level - 1] ?? (MASTERY_TIERS[0] as MasteryTier);
  const nextThreshold = (level < 5 ? t[level] : t[4]) ?? 100;
  const currentFloor = t[level - 1] ?? 0;
  const scoreSpan = Math.max(1, nextThreshold - currentFloor);
  const progress = level === 5 ? 1 : Math.min(1, Math.max(0, bestScore - currentFloor) / scoreSpan);

  return {
    level,
    title: currentTier.title,
    badge: currentTier.badge,
    color: currentTier.color,
    plays,
    bestScore,
    nextThreshold,
    progress,
  };
}

export function getInRunLevel(gameId: string, score: number): InRunLevel {
  const t = GAME_THRESHOLDS[gameId] ?? DEFAULT_THRESHOLDS;
  let level = 1;
  for (let l = 5; l >= 2; l -= 1) {
    if (score >= (t[l - 1] ?? 0)) {
      level = l;
      break;
    }
  }
  const tier = MASTERY_TIERS[level - 1] ?? (MASTERY_TIERS[0] as MasteryTier);
  const currentFloor = t[level - 1] ?? 0;
  const nextThreshold = (level < 5 ? t[level] : t[4]) ?? 100;
  const span = Math.max(1, nextThreshold - currentFloor);
  const progress = level === 5 ? 1 : Math.min(1, Math.max(0, score - currentFloor) / span);
  const pointsToNext = Math.max(0, nextThreshold - score);

  return {
    level,
    title: tier.title,
    badge: tier.badge,
    color: tier.color,
    currentFloor,
    nextThreshold,
    progress,
    pointsToNext,
  };
}
