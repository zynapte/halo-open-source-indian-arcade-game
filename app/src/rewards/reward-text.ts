import type { SpinReward } from '@halo/game-utils';
import { t } from '../i18n';

const ITEM_KEYS = {
  'xp-boost': 'shop.xp',
  'coin-boost': 'shop.coin',
  'streak-freeze': 'shop.freeze',
} as const;

/** A prize in words: "50 coins", "+1 life in every game", "XP boost". */
export function rewardText(reward: SpinReward): string {
  if (reward.kind === 'coins') return t('rewards.coins', { n: reward.amount });
  if (reward.kind === 'life') return t('rewards.life');
  return t(ITEM_KEYS[reward.item]);
}
