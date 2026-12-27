<script lang="ts">
  import Coins from '@lucide/svelte/icons/coins';
  import { appCoins } from '../state/coins.svelte';
  import { nav } from '../state/nav.svelte';
  import { t } from '../i18n';
</script>

<button
  type="button"
  class="coin-chip"
  onclick={() => nav.goTo('shop')}
  aria-label={t('shop.title')}
>
  <Coins size={16} aria-hidden="true" />
  <span class="amount">{appCoins.balance.toLocaleString()}</span>
</button>

<style>
  .coin-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border-radius: var(--radius-full);
    background: var(--color-surface-2);
    color: var(--color-gold);
    font-family: var(--font-display);
    font-weight: 800;
    font-size: var(--text-sm);
    cursor: pointer;
    box-shadow: var(--lift), var(--shadow-1);
    transition: transform var(--motion-fast) var(--ease-out);
  }

  .coin-chip:active {
    transform: scale(0.94);
  }
</style>
