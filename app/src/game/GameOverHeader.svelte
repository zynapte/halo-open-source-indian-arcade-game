<script lang="ts">
  import { Icon } from '@halo/ui';
  import Coins from '@lucide/svelte/icons/coins';
  import { t } from '../i18n';

  interface Props {
    shown: number;
    isPersonalBest: boolean;
    best: number | null;
    coins: number;
    completedChallenges: number;
  }

  let { shown, isPersonalBest, best, coins, completedChallenges }: Props = $props();
</script>

<header class="top">
  <h2 class="title">{t('game.gameOver')}</h2>
  <span class="score-val">{shown.toLocaleString()}</span>
  <p class="meta">
    {#if isPersonalBest}
      <span class="pb"><Icon name="trophy" size={16} />{t('game.newBest')}</span>
    {:else if best !== null}
      <span>{t('game.best', { value: best.toLocaleString() })}</span>
    {/if}
    {#if coins > 0}
      <span class="coins"><Coins size={16} aria-hidden="true" />+{coins}</span>
    {/if}
  </p>
  {#if completedChallenges > 0}
    <p class="done">{t('challenges.completed')}</p>
  {/if}
</header>

<style>
  .top {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    text-align: center;
  }

  .title {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-sm);
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .score-val {
    font-family: var(--font-display);
    font-size: 72px;
    line-height: 1.05;
    font-weight: 700;
    color: var(--overlay-accent, var(--color-text));
    font-variant-numeric: tabular-nums;
  }

  .meta {
    margin: var(--space-1) 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }

  .meta span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .pb {
    color: var(--color-success);
    font-weight: 600;
  }

  .coins {
    color: var(--color-gold);
    font-weight: 600;
  }

  .done {
    margin: var(--space-2) 0 0;
    color: var(--color-success);
    font-size: var(--text-sm);
    font-weight: 600;
  }
</style>
