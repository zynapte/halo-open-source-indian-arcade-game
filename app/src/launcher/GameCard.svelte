<script lang="ts">
  import { Icon } from '@halo/ui';
  import type { GameManifest } from '@halo/game-sdk';
  import { themeState } from '../boot/theme-state.svelte';
  import { appGamification } from '../state/gamification.svelte';
  import { t } from '../i18n';
  import MasteryChip from './MasteryChip.svelte';

  interface Props {
    manifest: GameManifest;
    bestScore?: number | null;
    /** Position in the grid; drives the entrance stagger. */
    index?: number;
    onopen: () => void;
  }

  let { manifest, bestScore, index = 0, onopen }: Props = $props();

  let isComingSoon = $derived(manifest.status === 'coming-soon');
  let coverSrc = $derived(manifest.coverImage || `/banners/${manifest.id}.svg`);
  let bannerSrc = $derived(
    themeState.isLight ? coverSrc.replace('/banners/', '/banners/light/') : coverSrc,
  );
  let imgLoaded = $state(false);
  let imgError = $state(false);
  let mastery = $derived(appGamification.getMastery(manifest.id));

  function handleClick(): void {
    if (isComingSoon) return;
    onopen();
  }
</script>

<div
  role="button"
  tabindex={isComingSoon ? -1 : 0}
  class="game-card"
  class:coming-soon={isComingSoon}
  style:--card-accent={manifest.accent}
  style:--i={Math.min(index, 10)}
  onclick={handleClick}
  onkeydown={(e) => {
    if (!isComingSoon && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      handleClick();
    }
  }}
>
  <div class="cover">
    {#if !imgError}
      <img
        src={bannerSrc}
        alt={manifest.name}
        class="banner-img"
        class:loaded={imgLoaded}
        onload={() => (imgLoaded = true)}
        onerror={() => (imgError = true)}
      />
    {/if}
    {#if !imgLoaded || imgError}
      <span class="cover-icon"><Icon name={manifest.icon} size={44} /></span>
    {/if}
    {#if isComingSoon}
      <span class="badge-soon">{t('launcher.soon')}</span>
    {/if}
  </div>

  <div class="info">
    <div class="title-row">
      <h3 class="name">{manifest.name}</h3>
      {#if !isComingSoon}
        <MasteryChip {mastery} />
      {/if}
    </div>

    {#if !isComingSoon && bestScore !== undefined && bestScore !== null}
      <div class="best-pill">
        <span>{t('launcher.best')}: {bestScore.toLocaleString()}</span>
      </div>
    {/if}
  </div>
</div>

<style>
  .game-card {
    min-width: 0;
    animation: hs-card-in var(--motion-slow) var(--ease-spring) both;
    animation-delay: calc(var(--i, 0) * var(--stagger));
    background: var(--gradient-surface);
    box-shadow: var(--lift), var(--shadow-1);
    border-radius: var(--radius-lg);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    cursor: pointer;
    position: relative;
    transition:
      transform var(--motion-base) var(--ease-out),
      box-shadow var(--motion-base);
  }

  .game-card:active:not(.coming-soon) {
    transform: scale(0.96);
  }

  .game-card.coming-soon {
    opacity: 0.6;
  }

  /* A flat block in the game's colour with its icon: no artwork, no gradients. */
  .cover {
    aspect-ratio: 8 / 5;
    flex: none;
    background: color-mix(in srgb, var(--card-accent) 40%, #0e1340);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }

  .banner-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--motion-base) var(--ease-out);
  }

  .banner-img.loaded {
    opacity: 0.95;
  }

  .cover-icon {
    color: #fff;
    display: flex;
  }

  .badge-soon {
    position: absolute;
    top: var(--space-2);
    right: var(--space-2);
    background: rgba(0, 0, 0, 0.6);
    color: var(--color-text-muted);
    font-size: 10px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: var(--radius-full);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .info {
    padding: var(--space-2);
  }

  .name {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-xs);
    line-height: 1.2;
    overflow-wrap: anywhere;
    color: var(--color-text);
  }

  .title-row {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-1);
  }
  .best-pill {
    margin-top: var(--space-1);
    display: inline-block;
    background: color-mix(in srgb, var(--color-gold) 18%, transparent);
    padding: 3px 8px;
    border-radius: var(--radius-full);
    font-size: 10px;
    font-weight: 700;
    color: var(--color-gold-dark);
  }
</style>
