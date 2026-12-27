import type { GameStorage } from '@halo/game-sdk';
import type { PlayerRecord } from './types';

const STORAGE_KEY = 'prime_ninja_player';
const DAY_MS = 24 * 60 * 60 * 1000;

export interface ComebackCheck {
  isComeback: boolean;
  streakDays: number;
  highestLevel: number;
}

export async function loadPlayerRecord(storage: GameStorage): Promise<PlayerRecord> {
  const data = await storage.get<PlayerRecord>(STORAGE_KEY);
  if (!data || typeof data.lastPlayedMs !== 'number') {
    return { lastPlayedMs: 0, streakDays: 0, highestLevel: 1, totalRuns: 0 };
  }
  return data;
}

export function evaluateComeback(record: PlayerRecord, now: number): ComebackCheck {
  if (record.lastPlayedMs === 0) {
    return { isComeback: false, streakDays: 1, highestLevel: 1 };
  }

  const gapDays = Math.floor((now - record.lastPlayedMs) / DAY_MS);

  // Player had a streak of 2+ days, took a sudden break of 2-5 days, and came back
  const isComeback = record.streakDays >= 2 && gapDays >= 2 && gapDays <= 5;
  let newStreak = record.streakDays;

  if (gapDays === 0) {
    newStreak = Math.max(1, record.streakDays);
  } else if (gapDays === 1) {
    newStreak = record.streakDays + 1;
  } else if (isComeback) {
    // Graceful streak preservation for returning ninjas
    newStreak = record.streakDays + 1;
  } else {
    newStreak = 1;
  }

  return { isComeback, streakDays: newStreak, highestLevel: record.highestLevel };
}

export async function savePlayerRecord(
  storage: GameStorage,
  record: PlayerRecord,
  currentLevel: number,
  now: number,
): Promise<void> {
  const updated: PlayerRecord = {
    lastPlayedMs: now,
    streakDays: record.streakDays,
    highestLevel: Math.max(record.highestLevel, currentLevel),
    totalRuns: record.totalRuns + 1,
  };
  await storage.set(STORAGE_KEY, updated);
}
