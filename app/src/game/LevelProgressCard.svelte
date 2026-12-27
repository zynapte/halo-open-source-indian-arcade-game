<script lang="ts">
  import PartyPopper from '@lucide/svelte/icons/party-popper';
  import BadgeIcon from '../ui/BadgeIcon.svelte';
  import { badgeEarnedBy } from '../badges/earned';
  import ShareBadgeButton from './ShareBadgeButton.svelte';
  import { onMount } from 'svelte';
  import { uiFx } from '../ui/feedback';
  import { easeOutCubic, type Badge, type InRunLevel } from '@halo/game-utils';
  import type { RunReward } from '../state/gamification.svelte';
  import { appGamification } from '../state/gamification.svelte';

  interface Props {
    reward: RunReward;
    inRunLevel?: InRunLevel | null;
    gameId?: string;
    gameName?: string;
    /** Called when the player taps Share on a badge they just earned. */
    onshare?: (badge: Badge, subtitle: string) => void;
  }

  let { reward, inRunLevel = null, gameId = '', gameName = '', onshare }: Props = $props();

  const earned = $derived(badgeEarnedBy(reward, gameId, gameName));
  let animatedXp = $state(0);

  onMount(() => {
    if (reward.didLevelUp) uiFx.levelUp();
    else if (reward.didMasteryLevelUp) uiFx.success();
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const p = Math.min(1, (now - start) / 500);
      animatedXp = Math.round(reward.xp.totalXp * easeOutCubic(p));
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  });
</script>

<div class="progress">
  {#if reward.didLevelUp}
    <p class="up" style:--up-col="var(--color-accent)">
      <PartyPopper size={16} aria-hidden="true" />
      <span>Level up · Lv.{reward.newLevel} {appGamification.tier.name}</span>
    </p>
  {:else if reward.didMasteryLevelUp}
    <p class="up" style:--up-col="var(--color-success)">
      <BadgeIcon name={reward.mastery.badge} size={16} />
      <span>Mastery up · {reward.mastery.title} (Lv.{reward.mastery.level})</span>
    </p>
  {/if}

  <div class="xp">
    <div class="xp-total">
      <span class="xp-val">+{animatedXp}</span>
      <span class="xp-label">XP</span>
    </div>
    <span class="bonus">
      {#if reward.xp.pbBonus > 0}+75 personal best{/if}
      {#if reward.xp.pbBonus > 0 && reward.xp.dailyBonus > 0}
        ·
      {/if}
      {#if reward.xp.dailyBonus > 0}+100 daily{/if}
    </span>
  </div>

  <div class="level" style:--tier-color={appGamification.tier.color}>
    <div class="row">
      <span class="lvl-name">
        <BadgeIcon name={appGamification.tier.badge} size={14} />
        Lv.{reward.newLevel}
        {appGamification.tier.name}
      </span>
      <span class="muted">
        {appGamification.levelProgress.currentLevelXp} / {appGamification.levelProgress.nextLevelXp}
      </span>
    </div>
    <div class="track">
      <div
        class="fill"
        style:width="{Math.round(appGamification.levelProgress.progress * 100)}%"
      ></div>
    </div>
  </div>

  <dl class="facts">
    {#if inRunLevel}
      <div class="row" style:--tier-color={inRunLevel.color}>
        <dt>Stage reached</dt>
        <dd>
          <BadgeIcon name={inRunLevel.badge} size={14} />
          Level {inRunLevel.level} · {inRunLevel.title}
        </dd>
      </div>
    {/if}
    <div class="row" style:--tier-color={reward.mastery.color}>
      <dt>Game mastery</dt>
      <dd>
        <BadgeIcon name={reward.mastery.badge} size={14} />
        Lv.{reward.mastery.level} · {reward.mastery.title}
      </dd>
    </div>
  </dl>

  {#if earned && onshare}
    <ShareBadgeButton
      label={earned.badge.title}
      onclick={() => onshare(earned.badge, earned.subtitle)}
    />
  {/if}
</div>

<style>
  /* No boxes inside the game-over card: just spaced rows with a thin progress bar. */
  .progress {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .up {
    margin: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    color: var(--up-col);
    font-family: var(--font-display);
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .xp {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .xp-total {
    display: inline-flex;
    align-items: baseline;
    gap: 4px;
    color: var(--color-gold);
  }
  .xp-val {
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 600;
  }
  .xp-label {
    font-size: var(--text-xs);
    font-weight: 700;
  }
  .bonus,
  .muted {
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }
  .level {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .lvl-name {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--tier-color, var(--color-text));
    font-size: var(--text-sm);
    font-weight: 600;
  }
  .track {
    width: 100%;
    height: 4px;
    background: var(--fill-2);
    border-radius: var(--radius-full);
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--tier-color, var(--color-success));
    border-radius: var(--radius-full);
    transition: width 0.4s ease-out;
  }
  .facts {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .facts dt {
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }
  .facts dd {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--tier-color, var(--color-text));
    font-size: var(--text-sm);
    font-weight: 600;
  }
</style>
