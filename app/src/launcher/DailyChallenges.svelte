<script lang="ts">
  import {
    BONUS_LIVES_PER_GAME,
    BONUS_XP,
    formatCountdown,
    isComplete,
    msUntilTomorrow,
  } from '@halo/game-utils';
  import Gift from '@lucide/svelte/icons/gift';
  import { registry } from '../registry';
  import { appCoins } from '../state/coins.svelte';
  import { appRewards } from '../state/rewards.svelte';
  import { appLives } from '../state/lives.svelte';
  import { appGamification } from '../state/gamification.svelte';
  import ChallengeRow from './ChallengeRow.svelte';
  import ChallengeSummary from './ChallengeSummary.svelte';
  import { uiFx } from '../ui/feedback';
  import { t } from '../i18n';

  const board = $derived(appLives.board);
  const done = $derived(board?.challenges.filter(isComplete).length ?? 0);
  const claimable = $derived(
    !!board &&
      (board.challenges.some((c) => isComplete(c) && !c.claimed) || appLives.canClaimBonus),
  );
  let open = $state(false);
  const nameOf = (id: string): string =>
    registry.find((e) => e.manifest.id === id)?.manifest.name ?? id;

  function toggle(): void {
    open = !open;
    uiFx.select();
  }

  async function claim(id: string): Promise<void> {
    const r = appLives.claim(id);
    if (r) {
      uiFx.success();
      appCoins.award(appCoins.rewards.challengeClaim, 'challenge');
      await appGamification.addXp(r.xp);
    }
  }
  async function claimBonus(): Promise<void> {
    const r = appLives.claimBonus();
    if (r) {
      uiFx.levelUp();
      appCoins.award(appCoins.rewards.challengeBonus, 'challenge-bonus');
      appRewards.recordDailyBonus();
      await appGamification.addXp(r.xp);
    }
  }
</script>

{#if board}
  <section class="panel hs-glass">
    <ChallengeSummary
      pips={board.challenges.map(isComplete)}
      {done}
      {claimable}
      {open}
      ontoggle={toggle}
    />

    {#if open}
      <div class="body">
        {#if appLives.streakAtRisk}
          <p class="risk">
            {t('lives.streakRisk', {
              n: appLives.streak,
              time: formatCountdown(msUntilTomorrow(appLives.now)),
            })}
          </p>
        {/if}
        <ul>
          {#each board.challenges as c, n (c.id)}
            <ChallengeRow
              challenge={c}
              gameName={nameOf(c.gameId)}
              index={n}
              onclaim={() => claim(c.id)}
            />
          {/each}
        </ul>
        <div class="bonus" class:ready={appLives.canClaimBonus}>
          <Gift size={20} aria-hidden="true" />
          <div class="bonus-text">
            <strong>{t('challenges.bonus')}</strong>
            <small
              >{t('challenges.bonusSub', { xp: BONUS_XP, n: BONUS_LIVES_PER_GAME })} · {t(
                'challenges.spinHint',
              )}</small
            >
          </div>
          {#if board.bonusClaimed}
            <span class="hs-claimed">{t('challenges.claimed')}</span>
          {:else if appLives.canClaimBonus}
            <button type="button" class="hs-claim" onclick={claimBonus}>
              {t('challenges.claim')}
            </button>
          {/if}
        </div>
      </div>
    {/if}
  </section>
{/if}

<style>
  .panel {
    border-radius: var(--radius-md);
    padding: 0;
    overflow: hidden;
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: 0 var(--space-3) var(--space-3);
    animation: hs-rise var(--motion-base) var(--ease-out) both;
  }
  .risk {
    margin: 0;
    font-size: 11px;
    color: var(--color-danger);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .bonus {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    background: rgba(231, 196, 106, 0.07);
    color: var(--color-gold);
  }
  .bonus.ready {
    background: rgba(231, 196, 106, 0.16);
    box-shadow: var(--glow-gold);
  }
  :global([data-theme='light']) .bonus {
    background: rgba(217, 119, 6, 0.08);
    color: #b45309;
  }
  :global([data-theme='light']) .bonus.ready {
    background: rgba(217, 119, 6, 0.14);
  }
  .bonus-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    color: var(--color-text);
  }
  small {
    font-size: 11px;
    color: var(--color-text-muted);
  }
</style>
