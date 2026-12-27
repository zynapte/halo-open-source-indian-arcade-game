<script lang="ts">
  import { onMount } from 'svelte';
  import { Button } from '@halo/ui';
  import Flame from '@lucide/svelte/icons/flame';
  import Check from '@lucide/svelte/icons/check';
  import { easeOutCubic } from '@halo/game-utils';
  import { appLives } from '../state/lives.svelte';
  import { uiFx } from '../ui/feedback';
  import { t } from '../i18n';

  interface Props {
    ondone: () => void;
  }

  let { ondone }: Props = $props();
  const streak = appLives.streak;
  const dots = appLives.streakDots;
  const counted = appLives.streakCountedToday;
  let shown = $state(0);

  const message = $derived(
    streak === 0
      ? t('streak.start')
      : counted
        ? t('streak.keep', { n: streak })
        : t('streak.risk', { n: streak + 1 }),
  );

  onMount(() => {
    if (streak > 0) uiFx.levelUp();
    else uiFx.nav();
    const start = performance.now();
    const DURATION = 900;
    let frame = requestAnimationFrame(function step(now) {
      const p = Math.min(1, (now - start) / DURATION);
      shown = Math.round(streak * easeOutCubic(p));
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  });
</script>

<div class="scrim" role="dialog" aria-modal="true" aria-label={t('streak.title')}>
  <div class="panel">
    <div class="flame-wrap" class:cold={streak === 0}>
      <div class="halo"></div>
      <Flame size={96} fill="currentColor" aria-hidden="true" />
    </div>
    <div class="count">{shown}</div>
    <div class="label">{t('streak.title')}</div>

    <div class="week" aria-hidden="true">
      {#each dots as lit, i (i)}
        <span class="dot" class:lit class:today={i === 6} style:--i={i}>
          {#if lit}<Check size={12} />{/if}
        </span>
      {/each}
    </div>

    <p class="msg">{message}</p>
    <Button variant="primary" size="lg" onclick={ondone}>{t('streak.continue')}</Button>
  </div>
</div>

<style>
  .scrim {
    position: absolute;
    inset: 0;
    z-index: 450;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-5);
    background: rgba(5, 3, 16, 0.88);
    backdrop-filter: blur(8px);
    animation: hs-rise var(--motion-slow) var(--ease-out) both;
  }
  .panel {
    width: 100%;
    max-width: 340px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-6) var(--space-5) var(--space-5);
    border-radius: var(--radius-lg);
    background: var(--gradient-surface);
    box-shadow: var(--lift), var(--shadow-2);
    text-align: center;
  }
  .flame-wrap {
    position: relative;
    color: #ffb347;
    animation: streak-flicker 1.4s ease-in-out infinite;
    animation-play-state: var(--ambient);
    transform-origin: 50% 90%;
  }
  .flame-wrap.cold {
    color: var(--color-text-muted);
    animation: none;
  }
  .halo {
    position: absolute;
    inset: -30px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 150, 40, 0.45), transparent 65%);
    filter: blur(8px);
    z-index: -1;
  }
  .cold .halo {
    display: none;
  }
  .count {
    font-family: var(--font-royal);
    font-size: 72px;
    line-height: 1;
    background: var(--gradient-gold);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .label {
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 0.3em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .week {
    display: flex;
    gap: var(--space-2);
    margin: var(--space-2) 0;
  }
  .dot {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-surface-2);
    color: #2a1a05;
    animation: hs-card-in var(--motion-slow) var(--ease-spring) both;
    animation-delay: calc(0.3s + var(--i) * var(--stagger));
  }
  .dot.lit {
    background: var(--gradient-gold);
    box-shadow: var(--glow-gold);
  }
  .dot.today:not(.lit) {
    box-shadow: 0 0 0 2px var(--color-gold);
  }
  .msg {
    margin: 0 0 var(--space-2);
    color: var(--color-text);
    font-size: var(--text-sm);
    line-height: 1.4;
  }
  @keyframes streak-flicker {
    0%,
    100% {
      transform: scale(1) rotate(-2deg);
    }
    50% {
      transform: scale(1.08) rotate(2deg);
    }
  }
</style>
