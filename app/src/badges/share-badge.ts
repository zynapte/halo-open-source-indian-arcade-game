import { toast } from '@halo/ui';
import type { AppServices } from '@halo/game-sdk';
import type { Badge } from '@halo/game-utils';
import { appProfile } from '../state/profile.svelte';
import { t } from '../i18n';

/** Share a badge card image through the OS share sheet and tell the player what happened. */
export async function shareBadge(
  services: Pick<AppServices, 'shareService'>,
  badge: Badge,
  subtitle: string,
): Promise<void> {
  const outcome = await services.shareService.shareBadge({
    title: badge.title,
    description: badge.description,
    level: badge.level,
    color: badge.color,
    rarity: badge.rarity,
    subtitle,
    milestone: badge.milestone,
    nickname: appProfile.current.nickname,
  });
  if (outcome === 'copied') toast.show(t('badges.copied'));
  else if (outcome === 'failed') toast.show(t('badges.shareFailed'));
}
