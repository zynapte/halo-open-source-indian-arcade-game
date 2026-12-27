<script lang="ts">
  import { Button, Sheet } from '@halo/ui';
  import Share2 from '@lucide/svelte/icons/share-2';
  import type { Badge } from '@halo/game-utils';
  import BadgeMedal from '../ui/BadgeMedal.svelte';
  import { t } from '../i18n';

  interface Props {
    badge: Badge | null;
    earned: boolean;
    onclose: () => void;
    onshare: (badge: Badge) => void;
  }

  let { badge, earned, onclose, onshare }: Props = $props();
</script>

<Sheet open={badge !== null} title={badge?.title ?? ''} {onclose}>
  {#if badge}
    <div class="detail" style:--c={badge.color}>
      <BadgeMedal {badge} locked={!earned} size={140} />
      <span class="rarity">{t(`badges.rarity.${badge.rarity}`)}</span>
      <p class="desc">{badge.description}</p>
      {#if earned}
        <Button variant="primary" size="lg" onclick={() => onshare(badge)}>
          <Share2 size={18} aria-hidden="true" />
          {t('badges.share')}
        </Button>
      {:else}
        <p class="locked">{t('badges.locked')}</p>
      {/if}
    </div>
  {/if}
</Sheet>

<style>
  .detail {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) 0 var(--space-4);
    text-align: center;
  }
  .rarity {
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: var(--c);
  }
  .desc,
  .locked {
    margin: 0;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }
</style>
