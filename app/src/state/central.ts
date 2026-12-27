import type { AppServices } from '@halo/game-sdk';

/** Stats namespace holding each player's totals across all games (the central leaderboard reads it). */
const CENTRAL_GAME_ID = '__halo__';
const LOOKUP_LIMIT = 50;

let services: AppServices | null = null;
let known: { profileId: string; xp: number; runs: number } | null = null;
let mirror: ((xp: number, runs: number) => void) | null = null;

/** Also send the totals somewhere else (the online board) whenever they are pushed. */
export function onCentralPush(listener: (xp: number, runs: number) => void): void {
  mirror = listener;
}

export function initCentral(app: AppServices): void {
  services = app;
  known = null;
}

/** What the database already holds for the active player (so only the new part is added). */
async function baseline(
  app: AppServices,
): Promise<{ profileId: string; xp: number; runs: number }> {
  const profileId = app.profileService.active().id;
  if (known?.profileId === profileId) return known;
  const rows = await app.leaderboardService.central(LOOKUP_LIMIT);
  const own = rows.find((row) => row.profileId === profileId);
  known = { profileId, xp: own?.xp ?? 0, runs: own?.runs ?? 0 };
  return known;
}

/**
 * Bring the central leaderboard up to date with the player's totals (XP across all games and runs played).
 * Safe to call after every change: only the difference is written, so older XP is picked up the first time.
 */
export async function pushCentral(totalXp: number, totalRuns: number): Promise<void> {
  mirror?.(totalXp, totalRuns);
  if (!services) return;
  try {
    const base = await baseline(services);
    const records = services.recordsFactory(CENTRAL_GAME_ID);
    const dx = totalXp - base.xp;
    const dr = totalRuns - base.runs;
    if (dx > 0) await records.incrementStat('xp', dx);
    if (dr > 0) await records.incrementStat('runs', dr);
    known = { ...base, xp: base.xp + Math.max(0, dx), runs: base.runs + Math.max(0, dr) };
  } catch {
    // The leaderboard is a nicety: never let it break a run.
  }
}
