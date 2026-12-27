import type { LivesMode } from '@halo/game-sdk';
import { COIN_RULES, isSharedDeviceMode } from '@halo/game-utils';
import type { RunReward } from '../state/gamification.svelte';
import { appCoins } from '../state/coins.svelte';
import { appCloud } from '../cloud/cloud.svelte';
import { appGamification } from '../state/gamification.svelte';
import { appLives } from '../state/lives.svelte';
import { appRewards } from '../state/rewards.svelte';
import { track } from '../telemetry/analytics';

export interface FinishedRun {
  gameId: string;
  /** Lives mode of the run (default standard): scales coins and XP, and decides whether it goes online. */
  livesMode?: LivesMode;
  mode: string;
  score: number;
  durationMs: number;
  isPersonalBest: boolean;
}

/** Coins for a finished run, plus a payout when it also levelled the player or the game up. */
export function payRunCoins(run: FinishedRun, reward: RunReward, isDaily: boolean): number {
  const paid = appCoins.earnForRun({
    gameId: run.gameId,
    score: run.score,
    durationMs: run.durationMs,
    isPersonalBest: run.isPersonalBest,
    isDaily,
    livesMode: run.livesMode,
  });
  if (reward.didLevelUp) track('level_up', { level: reward.newLevel });
  const extra =
    (reward.didLevelUp ? appCoins.rewards.playerLevelUp : 0) +
    (reward.didMasteryLevelUp ? appCoins.rewards.masteryLevelUp : 0);
  appCoins.award(extra, 'level');
  return paid.total + extra;
}

/** Record a finished run: XP and mastery first, then the coins it earned. */
export async function settleRun(run: FinishedRun): Promise<{ reward: RunReward; coins: number }> {
  // A run too short to pay coins must not use up today's Daily bonus.
  const isDaily =
    run.mode === 'daily' &&
    run.durationMs >= COIN_RULES.minRunMs &&
    appGamification.claimDaily(run.gameId);
  const reward = await appGamification.recordRun({
    gameId: run.gameId,
    score: run.score,
    durationMs: run.durationMs,
    isPersonalBest: run.isPersonalBest,
    isDaily,
    livesMode: run.livesMode,
  });
  appRewards.recordRun({
    gameId: run.gameId,
    xp: reward.xp.totalXp,
    isPersonalBest: run.isPersonalBest,
  });
  return { reward, coins: payRunCoins(run, reward, isDaily) };
}

/**
 * Everything that follows a finished run: the online board (for a personal best), XP and coins, and today's
 * challenges. Returns how many challenges the run completed.
 */
export function finishRun(
  run: FinishedRun & { direction: 'higher' | 'lower' },
  onSettled: (out: { reward: RunReward; coins: number }) => void,
): number {
  // Only Standard scores go online: Hardcore stays on this device until it has its own console boards.
  if (run.isPersonalBest && (run.livesMode ?? 'standard') === 'standard') {
    const { gameId, mode, score, direction } = run;
    void appCloud.submitScore({ gameId, mode, score, direction });
  }
  track('game_over', {
    game_id: run.gameId,
    mode: run.mode,
    score: run.score,
    duration_s: Math.round(run.durationMs / 1000),
    personal_best: run.isPersonalBest,
    lives_mode: run.livesMode ?? 'standard',
  });
  // Pass & Play earns nothing: no coins, XP or challenge progress.
  if (isSharedDeviceMode(run.mode)) return 0;
  void settleRun(run).then(onSettled);
  const { gameId, score, durationMs } = run;
  return appLives.recordRun({ gameId, score, durationMs }).length;
}
