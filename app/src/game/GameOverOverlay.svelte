<script lang="ts">
  import { onMount } from 'svelte';
  import { Button } from '@halo/ui';
  import { easeOutCubic, type Badge, type InRunLevel } from '@halo/game-utils';
  import type { RunReward } from '../state/gamification.svelte';
  import GameOverHeader from './GameOverHeader.svelte';
  import LevelProgressCard from './LevelProgressCard.svelte';
  import LivesChip from './LivesChip.svelte';
  import { t } from '../i18n';

  const COUNT_UP_MS = 600;

  interface Props {
    score: number;
    isPersonalBest: boolean;
    best: number | null;
    reward?: RunReward | null;
    inRunLevel?: InRunLevel | null;
    gameId: string;
    gameName?: string;
    onShareBadge?: (badge: Badge, subtitle: string) => void;
    completedChallenges?: number;
    /** Coins earned by this run. */
    coins?: number;
    onCelebrate: () => void;
    accent: string;
    onRetry: () => void;
    canRevive?: boolean;
    onRevive?: () => void;
    onShare: () => void;
    onHome: () => void;
    onLeaderboard: () => void;
  }

  let {
    score,
    isPersonalBest,
    best,
    reward = null,
    inRunLevel = null,
    gameId,
    gameName = '',
    onShareBadge,
    completedChallenges = 0,
    coins = 0,
    accent,
    onCelebrate,
    onRetry,
    canRevive = false,
    onRevive,
    onShare,
    onHome,
    onLeaderboard,
  }: Props = $props();

  let shown = $state(0);
  let celebrated = false;

  function motionIsReduced(): boolean {
    return (
      getComputedStyle(document.documentElement).getPropertyValue('--motion-base').trim() === '0ms'
    );
  }

  onMount(() => {
    if (motionIsReduced()) {
      shown = score;
      return;
    }
    const startedAt = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, (now - startedAt) / COUNT_UP_MS);
      shown = Math.round(score * easeOutCubic(progress));
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  });

  $effect(() => {
    if (isPersonalBest && !celebrated) {
      celebrated = true;
      onCelebrate();
    }
  });
</script>

<div class="game-over-overlay">
  <div class="card" style:--overlay-accent={accent}>
    <GameOverHeader {shown} {isPersonalBest} {best} {coins} {completedChallenges} />

    {#if reward}
      <LevelProgressCard {reward} {inRunLevel} {gameId} {gameName} onshare={onShareBadge} />
    {/if}

    <div class="actions">
      <Button variant="primary" size="lg" onclick={onRetry}>
        {t('game.newGame')}
      </Button>
      {#if canRevive && onRevive}
        <Button variant="secondary" size="md" onclick={onRevive}>
          <span class="stack">
            <span>{t('game.revive')}</span>
            <small>{t('lives.cost')}</small>
          </span>
        </Button>
      {/if}
      <nav class="links">
        <button type="button" onclick={onShare}>{t('game.share')}</button>
        <button type="button" onclick={onLeaderboard}>{t('leaderboard.title')}</button>
        <button type="button" onclick={onHome}>{t('game.home')}</button>
      </nav>
      <div class="lives-row"><LivesChip {gameId} timer /></div>
    </div>
  </div>
</div>

<style>
  .game-over-overlay {
    position: absolute;
    inset: 0;
    background: var(--scrim);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-5);
    z-index: 60;
    overflow-y: auto;
  }

  .card {
    width: 100%;
    max-width: 340px;
    margin: auto;
    background: var(--color-surface);
    border-radius: var(--radius-lg);
    padding: var(--space-6) var(--space-5) var(--space-5);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-5);
    box-shadow: var(--shadow-2);
  }

  .actions {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .stack {
    display: flex;
    flex-direction: column;
    align-items: center;
    line-height: 1.15;
  }

  .stack small {
    font-size: var(--text-xs);
    font-weight: 500;
    opacity: 0.8;
  }

  .links {
    display: flex;
    justify-content: space-between;
    padding: 0 var(--space-2);
  }

  .links button {
    background: transparent;
    color: var(--color-text-muted);
    font: inherit;
    font-size: var(--text-sm);
    font-weight: 600;
    padding: var(--space-2);
    cursor: pointer;
  }

  .links button:active {
    color: var(--color-text);
  }

  .lives-row {
    display: flex;
    justify-content: center;
  }
</style>
