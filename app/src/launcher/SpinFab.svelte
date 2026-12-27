<script lang="ts">
  import FerrisWheel from '@lucide/svelte/icons/ferris-wheel';
  import { appRewards } from '../state/rewards.svelte';
  import { nav } from '../state/nav.svelte';
  import { t } from '../i18n';
</script>

<!-- A small spin button that floats at the bottom of the home screen; it lights up when a spin is waiting. -->
<button
  type="button"
  class="fab"
  class:ready={appRewards.attention}
  aria-label={appRewards.spins > 0
    ? `${t('rewards.title')}: ${t('rewards.spinsLeft', { n: appRewards.spins })}`
    : t('rewards.title')}
  onclick={() => nav.goTo('rewards')}
>
  <FerrisWheel size={22} aria-hidden="true" />
  {#if appRewards.spins > 0}<span class="badge">{appRewards.spins}</span>{/if}
</button>

<style>
  .fab {
    position: fixed;
    right: var(--space-4);
    bottom: calc(var(--safe-bottom) + var(--space-4));
    z-index: 20;
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-md);
    background: var(--gradient-surface);
    color: var(--color-gold);
    box-shadow: var(--lift), var(--shadow-2, var(--shadow-1));
    cursor: pointer;
  }

  .fab.ready {
    background: var(--gradient-gold);
    color: #4a2a00;
    animation: fab-pulse 1.8s ease-in-out infinite;
    animation-play-state: var(--ambient, running);
  }

  .badge {
    position: absolute;
    top: -6px;
    right: -6px;
    min-width: 20px;
    height: 20px;
    padding: 0 5px;
    box-sizing: border-box;
    border-radius: var(--radius-full);
    background: var(--color-accent);
    color: #fff;
    font-size: 11px;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  @keyframes fab-pulse {
    0%,
    100% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.08);
    }
  }
</style>
