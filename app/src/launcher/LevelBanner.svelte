<script lang="ts">
  import { appGamification } from '../state/gamification.svelte';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import BadgeIcon from '../ui/BadgeIcon.svelte';
  import { nav } from '../state/nav.svelte';
  import { t } from '../i18n';

  const tier = $derived(appGamification.tier);
  const progress = $derived(appGamification.levelProgress);
</script>

<button
  type="button"
  class="level-banner hs-glass"
  style:--tier-color={tier.color}
  aria-label={t('badges.title')}
  onclick={() => nav.goTo('badges')}
>
  <div class="medal hs-ring" style:--ring-color={tier.color}>
    <BadgeIcon name={tier.badge} size={22} />
  </div>
  <div class="body">
    <div class="meta">
      <span class="tier">Lv.{appGamification.playerLevel} {tier.name}</span>
      <span class="xp">{progress.currentLevelXp} / {progress.nextLevelXp} XP</span>
    </div>
    <div class="track">
      <div class="fill" style:width="{Math.round(progress.progress * 100)}%"></div>
    </div>
  </div>
  <ChevronRight size={18} class="chev" aria-hidden="true" />
</button>

<style>
  .level-banner {
    font: inherit;
    color: inherit;
    text-align: left;
    width: 100%;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    border-radius: var(--radius-md);
    padding: var(--space-2) var(--space-3);
  }

  .medal {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-bg);
    color: var(--tier-color);
    animation: hs-pop var(--motion-slow) var(--ease-spring) calc(var(--stagger) * 5) both;
  }

  .body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .meta {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }

  .tier {
    font-family: var(--font-display);
    font-weight: 700;
    font-size: var(--text-sm);
    color: var(--tier-color);
  }

  :global([data-theme='light']) .tier {
    color: color-mix(in srgb, var(--tier-color) 70%, #120d2b);
    text-shadow: none;
  }

  :global([data-theme='light']) .medal {
    background: var(--color-surface-2);
    box-shadow: 0 0 0 1px rgba(20, 14, 45, 0.08);
  }

  .xp {
    font-size: 11px;
    font-weight: 600;
    color: var(--color-text-muted);
  }

  .track {
    height: 8px;
    border-radius: var(--radius-full);
    background: var(--fill-2);
    overflow: hidden;
  }

  :global([data-theme='light']) .track {
    background: var(--color-surface-2);
  }

  .fill {
    position: relative;
    height: 100%;
    overflow: hidden;
    border-radius: var(--radius-full);
    background: var(--tier-color);
    transition: width var(--motion-slow) var(--ease-out);
    animation: hs-reveal calc(var(--motion-slow) * 3) var(--ease-out) calc(var(--stagger) * 4) both;
  }

  :global([data-theme='light']) .fill {
    background: var(--tier-color);
  }

  .fill::after {
    content: '';
    position: absolute;
    inset: 0;
    background: none;
    transform: translateX(-120%);
    animation: hs-sheen 2.8s ease-in-out 1.2s infinite;
    animation-play-state: var(--ambient);
  }
  .level-banner :global(.chev) {
    color: var(--color-text-muted);
    flex-shrink: 0;
  }
</style>
