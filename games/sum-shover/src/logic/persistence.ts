import { STORAGE_KEYS } from '../config';
import type { CampaignProgress } from './types';

export function defaultCampaignProgress(): CampaignProgress {
  return {
    unlockedLevel: 1,
    levels: {},
    blitzBestScore: 0,
    blitzBestRooms: 0,
    dailyCompleted: {},
  };
}

function normalizeProgress(parsed: Partial<CampaignProgress>): CampaignProgress {
  const base = defaultCampaignProgress();
  if (typeof parsed.unlockedLevel === 'number') {
    base.unlockedLevel = Math.max(1, parsed.unlockedLevel);
  }
  if (parsed.levels && typeof parsed.levels === 'object') base.levels = parsed.levels;
  if (typeof parsed.blitzBestScore === 'number') base.blitzBestScore = parsed.blitzBestScore;
  if (typeof parsed.blitzBestRooms === 'number') base.blitzBestRooms = parsed.blitzBestRooms;
  if (parsed.dailyCompleted && typeof parsed.dailyCompleted === 'object') {
    base.dailyCompleted = parsed.dailyCompleted;
  }
  return base;
}

export function loadProgress(): CampaignProgress {
  if (typeof localStorage === 'undefined') return defaultCampaignProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.campaignProgress);
    if (!raw) return defaultCampaignProgress();
    return normalizeProgress(JSON.parse(raw) as Partial<CampaignProgress>);
  } catch {
    return defaultCampaignProgress();
  }
}

export function saveProgress(progress: CampaignProgress): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.campaignProgress, JSON.stringify(progress));
  } catch {
    // Storage quota or privacy mode fallback
  }
}

export function recordLevelWin(
  progress: CampaignProgress,
  levelNumber: number,
  moves: number,
  stars: number,
): CampaignProgress {
  const key = String(levelNumber);
  const existing = progress.levels[key];
  const updated: CampaignProgress = {
    ...progress,
    unlockedLevel: Math.min(30, Math.max(progress.unlockedLevel, levelNumber + 1)),
    levels: {
      ...progress.levels,
      [key]: {
        stars: existing ? Math.max(existing.stars, stars) : stars,
        bestMoves: existing ? Math.min(existing.bestMoves, moves) : moves,
      },
    },
  };
  saveProgress(updated);
  return updated;
}

export function recordBlitzResult(
  progress: CampaignProgress,
  score: number,
  roomsCleared: number,
): CampaignProgress {
  const updated: CampaignProgress = {
    ...progress,
    blitzBestScore: Math.max(progress.blitzBestScore, score),
    blitzBestRooms: Math.max(progress.blitzBestRooms, roomsCleared),
  };
  saveProgress(updated);
  return updated;
}

export function recordDailyWin(
  progress: CampaignProgress,
  dateKey: string,
  moves: number,
): CampaignProgress {
  const existing = progress.dailyCompleted[dateKey];
  const updated: CampaignProgress = {
    ...progress,
    dailyCompleted: {
      ...progress.dailyCompleted,
      [dateKey]: { moves: existing ? Math.min(existing.moves, moves) : moves, date: dateKey },
    },
  };
  saveProgress(updated);
  return updated;
}

export function totalStarsEarned(progress: CampaignProgress): number {
  return Object.values(progress.levels).reduce((sum, rec) => sum + rec.stars, 0);
}
