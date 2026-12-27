<script lang="ts">
  import { Button } from '@halo/ui';
  import { canClaimSeason, seasonProgress } from '@halo/game-utils';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import { appRewards } from '../state/rewards.svelte';
  import { currentLocale, t } from '../i18n';
  import { uiFx } from '../ui/feedback';

  const season = $derived(appRewards.season);
  const month = $derived(
    new Intl.DateTimeFormat(currentLocale(), { month: 'long' }).format(
      new Date(`${season.key}-01T12:00:00`),
    ),
  );

  function claim(id: string): void {
    if (appRewards.claimSeason(id)) uiFx.success();
  }
</script>

<section class="season">
  <h2><CalendarDays size={18} aria-hidden="true" />{t('rewards.season', { month })}</h2>
  <ul>
    {#each appRewards.challenges as c (c.id)}
      {@const done = seasonProgress(season, c)}
      {@const claimed = season.claimed.includes(c.id)}
      <li class="row">
        <div class="text">
          <strong>{t(`season.${c.id}`, { n: c.target.toLocaleString() })}</strong>
          <small>{t('rewards.reward', { spins: c.spins, coins: c.coins })}</small>
          <span class="bar"
            ><span class="fill" style:width="{(done / c.target) * 100}%"></span></span
          >
        </div>
        {#if claimed}
          <span class="claimed">{t('challenges.claimed')}</span>
        {:else if canClaimSeason(season, c)}
          <Button variant="primary" size="md" onclick={() => claim(c.id)}
            >{t('challenges.claim')}</Button
          >
        {:else}
          <span class="count">{done.toLocaleString()}/{c.target.toLocaleString()}</span>
        {/if}
      </li>
    {/each}
  </ul>
</section>

<style>
  .season {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  h2 {
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-family: var(--font-display);
    font-size: var(--text-md);
    text-transform: capitalize;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-4);
    border-radius: var(--radius-lg);
    background: var(--gradient-surface);
  }

  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  small,
  .count,
  .claimed {
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }

  .count {
    font-variant-numeric: tabular-nums;
  }

  .bar {
    height: 8px;
    border-radius: 4px;
    background: var(--fill-2);
    overflow: hidden;
  }

  .fill {
    display: block;
    height: 100%;
    border-radius: 4px;
    background: var(--gradient-gold);
    transition: width 0.5s var(--ease-out);
  }
</style>
