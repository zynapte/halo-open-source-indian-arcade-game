<script lang="ts">
  import { appProfile } from '../state/profile.svelte';
  import { appLives } from '../state/lives.svelte';
  import Flame from '@lucide/svelte/icons/flame';
  import LivesChip from '../game/LivesChip.svelte';
  import TrialBanner from './TrialBanner.svelte';
  import { POOL } from '../state/lives-types';
  import { t } from '../i18n';

  const streak = $derived(appLives.streak);
</script>

<div class="hero">
  <h1 class="name">{appProfile.current.nickname}</h1>
  <div class="stats">
    {#if appLives.trialLeft > 0}
      <TrialBanner />
    {:else}
      <LivesChip gameId={POOL} timer />
    {/if}
    <div class="streak" class:cold={streak === 0} class:risk={appLives.streakAtRisk}>
      <span class="flame"><Flame size={16} fill="currentColor" aria-hidden="true" /></span>
      <span class="count">{streak}</span>
      <span class="label"
        >{streak === 0 ? t('launcher.noStreak') : t('streak.title').toLowerCase()}</span
      >
    </div>
  </div>
</div>

<style>
  .hero {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .name {
    min-width: 0;
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-lg);
    line-height: 1.1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .streak {
    flex-shrink: 0;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: var(--radius-full);
    background: var(--fill-1);
    color: var(--color-gold);
    font-weight: 800;
    font-size: var(--text-sm);
    animation-play-state: var(--ambient);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .streak.cold {
    background: var(--fill-1);
    color: var(--color-text-muted);
    animation: none;
    box-shadow: var(--lift), var(--shadow-1);
  }
  .streak.risk {
    color: #ff6b87;
    box-shadow: var(--lift), var(--shadow-1);
  }
  :global([data-theme='light']) .streak:not(.cold) {
    background: rgba(217, 119, 6, 0.1);
    color: #c2410c;
  }
  :global([data-theme='light']) .streak.risk {
    background: rgba(225, 29, 72, 0.1);
    color: #be123c;
  }
  .streak.cold .flame {
    filter: grayscale(1);
    animation: none;
  }
  .streak.cold .count {
    display: none;
  }
  .label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.4px;
  }
  .flame {
    display: inline-block;
    transform-origin: 50% 90%;
    animation: hs-flame 1.3s ease-in-out infinite;
    animation-play-state: var(--ambient);
  }

  .stats {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }
</style>
