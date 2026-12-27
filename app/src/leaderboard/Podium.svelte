<script lang="ts">
  import { Avatar } from '@halo/ui';
  import Crown from '@lucide/svelte/icons/crown';
  import { t } from '../i18n';

  interface Place {
    rank: number;
    avatar: string;
    nickname: string;
    value: string;
    mine: boolean;
  }

  let { places }: { places: Place[] } = $props();

  /** Second place on the left, first in the middle, third on the right. */
  const order = $derived(
    [places[1], places[0], places[2]].filter((p): p is Place => p !== undefined),
  );
</script>

<div class="podium">
  {#each order as place (place.rank)}
    <div class="col p{place.rank}" class:mine={place.mine}>
      {#if place.rank === 1}<span class="crown"><Crown size={20} aria-hidden="true" /></span>{/if}
      <Avatar id={place.avatar} size={place.rank === 1 ? 56 : 44} />
      <strong class="name">{place.nickname}</strong>
      {#if place.mine}<span class="you">{t('leaderboard.you')}</span>{/if}
      <span class="value">{place.value}</span>
      <span class="step"><span class="num">{place.rank}</span></span>
    </div>
  {/each}
</div>

<style>
  .podium {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: var(--space-2);
    padding: var(--space-3) 0 0;
  }

  .col {
    flex: 1;
    max-width: 120px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    text-align: center;
  }

  .crown {
    color: var(--color-gold);
    display: flex;
  }

  .name {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--text-sm);
  }

  .you {
    font-size: 10px;
    font-weight: 800;
    color: var(--color-gold);
    text-transform: uppercase;
  }

  .value {
    font-family: var(--font-display);
    font-weight: 800;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .step {
    width: 100%;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding-top: var(--space-2);
    border-radius: var(--radius-sm) var(--radius-sm) 0 0;
    box-sizing: border-box;
    font-family: var(--font-display);
    font-weight: 700;
    font-size: var(--text-2xl);
    color: #fff;
  }

  .p1 .step {
    height: 96px;
    background: var(--gradient-gold);
    color: #4a2a00;
  }

  .p2 .step {
    height: 68px;
    background: #c9d0f5;
    color: #2a3270;
  }

  .p3 .step {
    height: 52px;
    background: #e58f55;
  }

  .mine .name {
    color: var(--color-gold);
  }
</style>
