<script lang="ts">
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Target from '@lucide/svelte/icons/target';
  import { t } from '../i18n';

  interface Props {
    /** One flag per challenge: true when it is complete. */
    pips: boolean[];
    done: number;
    claimable: boolean;
    open: boolean;
    ontoggle: () => void;
  }

  let { pips, done, claimable, open, ontoggle }: Props = $props();
</script>

<button type="button" class="summary" aria-expanded={open} onclick={ontoggle}>
  <span class="icon"><Target size={18} aria-hidden="true" /></span>
  <span class="title">{t('challenges.open')}</span>
  <span class="pips" aria-hidden="true">
    {#each pips as on, i (i)}<span class="pip" class:on></span>{/each}
  </span>
  <span class="count">{done}/{pips.length}</span>
  {#if claimable}<span class="ready">{t('challenges.ready')}</span>{/if}
  <span class="chev" class:open><ChevronDown size={18} aria-hidden="true" /></span>
</button>

<style>
  .summary {
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: 0 var(--space-3);
    height: 48px;
    font: inherit;
    color: var(--color-text);
    background: transparent;
    cursor: pointer;
    text-align: left;
  }
  .icon {
    display: flex;
    color: var(--color-gold);
  }
  .title {
    flex: 1;
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .pips {
    display: flex;
    gap: 4px;
  }
  .pip {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--fill-3);
  }
  .pip.on {
    background: var(--gradient-gold);
  }
  .count {
    font-size: 11px;
    font-weight: 800;
    color: var(--color-text-muted);
    min-width: 26px;
    text-align: right;
  }
  .ready {
    font-size: 10px;
    font-weight: 900;
    padding: 3px 9px;
    border-radius: var(--radius-full);
    background: var(--gradient-gold);
    color: #2a1a05;
    animation: hs-pulse 1.2s ease-in-out infinite;
    animation-play-state: var(--ambient);
  }
  .chev {
    display: flex;
    color: var(--color-text-muted);
    transition: transform var(--motion-base) var(--ease-out);
  }
  .chev.open {
    transform: rotate(180deg);
  }
</style>
