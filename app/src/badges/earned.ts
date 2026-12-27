import { levelBadge, masteryBadge, type Badge } from '@halo/game-utils';
import type { RunReward } from '../state/gamification.svelte';

export interface EarnedBadge {
  badge: Badge;
  /** Label shown on the share image, e.g. the game name. */
  subtitle: string;
}

/** The badge a finished run unlocked, if any. A level-up wins over a mastery-up. */
export function badgeEarnedBy(
  reward: RunReward,
  gameId: string,
  gameName: string,
): EarnedBadge | null {
  if (reward.didLevelUp) return { badge: levelBadge(reward.newLevel), subtitle: 'Player level' };
  if (reward.didMasteryLevelUp && gameId) {
    return { badge: masteryBadge(gameId, gameName, reward.mastery.level), subtitle: gameName };
  }
  return null;
}
