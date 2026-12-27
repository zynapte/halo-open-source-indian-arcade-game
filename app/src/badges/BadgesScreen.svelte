<script lang="ts">
  import { IconButton, Icon } from '@halo/ui';
  import { allLevelBadges, masteryBadges, type Badge } from '@halo/game-utils';
  import type { AppServices } from '../boot/create-services';
  import { registry } from '../registry';
  import { nav } from '../state/nav.svelte';
  import { appGamification } from '../state/gamification.svelte';
  import BadgeMedal from '../ui/BadgeMedal.svelte';
  import BadgeSheet from './BadgeSheet.svelte';
  import { shareBadge } from './share-badge';
  import { t } from '../i18n';

  interface Props {
    services: AppServices;
  }

  let { services }: Props = $props();

  const games = registry.filter((e) => e.manifest.status === 'live' && !e.manifest.debugOnly);
  const levelBadges = allLevelBadges();
  let open = $state<{ badge: Badge; earned: boolean; subtitle: string } | null>(null);

  const levelEarned = (b: Badge): boolean => b.level <= appGamification.playerLevel;
  const masteryEarned = (b: Badge): boolean =>
    b.level <= appGamification.getMastery(b.gameId ?? '').level;
  const earnedCount = $derived(
    levelBadges.filter(levelEarned).length +
      games.reduce((n, g) => n + appGamification.getMastery(g.manifest.id).level, 0),
  );
</script>

<div class="screen">
  <header class="header">
    <IconButton label="Back" onclick={() => nav.back()}><Icon name="arrow-left" /></IconButton>
    <h1>{t('badges.title')}</h1>
    <span class="count">{earnedCount}</span>
  </header>

  <section>
    <h2>{t('badges.player')}</h2>
    <div class="grid">
      {#each levelBadges as b (b.id)}
        <button
          type="button"
          class="cell"
          onclick={() =>
            (open = { badge: b, earned: levelEarned(b), subtitle: t('badges.playerLevel') })}
        >
          <BadgeMedal badge={b} locked={!levelEarned(b)} size={58} />
        </button>
      {/each}
    </div>
  </section>

  {#each games as g (g.manifest.id)}
    <section>
      <h2>{g.manifest.name}</h2>
      <div class="row">
        {#each masteryBadges(g.manifest.id, g.manifest.name) as b (b.id)}
          <button
            type="button"
            class="cell"
            onclick={() =>
              (open = { badge: b, earned: masteryEarned(b), subtitle: g.manifest.name })}
          >
            <BadgeMedal badge={b} locked={!masteryEarned(b)} size={52} />
          </button>
        {/each}
      </div>
    </section>
  {/each}
</div>

<BadgeSheet
  badge={open?.badge ?? null}
  earned={open?.earned ?? false}
  onclose={() => (open = null)}
  onshare={(b) => void shareBadge(services, b, open?.subtitle ?? '')}
/>

<style>
  .screen {
    height: 100%;
    overflow-y: auto;
    box-sizing: border-box;
    padding: calc(var(--safe-top) + var(--space-4)) var(--gutter)
      calc(var(--safe-bottom) + var(--space-4));
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-xl);
  }
  .count {
    min-width: 44px;
    text-align: right;
    font-weight: 800;
    color: var(--color-accent-2);
  }
  h2 {
    margin: 0 0 var(--space-2);
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(62px, 1fr));
    gap: var(--space-2);
  }
  .row {
    display: flex;
    gap: var(--space-2);
  }
  .cell {
    display: flex;
    justify-content: center;
    background: none;
    padding: 2px;
    cursor: pointer;
    transition: transform var(--motion-fast) var(--ease-out);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .cell:active {
    transform: scale(0.9);
  }
</style>
