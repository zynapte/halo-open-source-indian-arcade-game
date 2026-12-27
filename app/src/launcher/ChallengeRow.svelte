<script lang="ts">
  import { describeChallenge, isComplete, type Challenge } from '@halo/game-utils';
  import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
  import { t } from '../i18n';

  interface Props {
    challenge: Challenge;
    gameName: string;
    /** Position in the list; drives the entrance stagger. */
    index: number;
    onclaim: () => void;
  }

  let { challenge: c, gameName, index, onclaim }: Props = $props();
  const done = $derived(isComplete(c));
</script>

<li class="row hs-slide" class:done style:--i={index}>
  <div class="info">
    <span class="game">{gameName}</span>
    <span class="what">{describeChallenge(c)}</span>
    <div class="bar">
      <div class="fill" style:width="{Math.round((c.progress / c.target) * 100)}%"></div>
    </div>
  </div>
  <div class="reward">
    <span>+{c.rewardXp} XP</span>
    <span class="life">
      <Gamepad2 size={12} aria-hidden="true" />
      +{c.rewardLives}
    </span>
    {#if c.claimed}
      <span class="hs-claimed">{t('challenges.claimed')}</span>
    {:else if done}
      <button type="button" class="hs-claim" onclick={onclaim}>{t('challenges.claim')}</button>
    {/if}
  </div>
</li>

<style>
  .row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    background: transparent;
    box-shadow: var(--lift), var(--shadow-1);
  }
  .row.done {
    animation: hs-slide-in var(--motion-slow) var(--ease-out) calc(var(--i, 0) * var(--stagger))
      both;
    animation-play-state: running, var(--ambient);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .game {
    font-weight: 700;
    font-size: var(--text-sm);
  }
  .what {
    font-size: 11px;
    color: var(--color-text-muted);
  }
  .bar {
    height: 4px;
    margin-top: 2px;
    border-radius: var(--radius-full);
    background: var(--fill-2);
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--color-accent);
    transform-origin: left;
    animation: hs-grow calc(var(--motion-slow) * 3) var(--ease-out) calc(var(--stagger) * 5) both;
    transition: width var(--motion-slow) var(--ease-out);
  }
  .reward {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    font-size: 11px;
    font-weight: 700;
  }
  .life {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    color: #ff6b87;
  }
</style>
