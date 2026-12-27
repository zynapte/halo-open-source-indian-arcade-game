<script lang="ts">
  import { offeredModes } from '@halo/game-sdk';
  import { registry, type RegistryEntry } from '../registry';
  import { appFlags } from '../cloud/flags.svelte';
  import { appGamification } from '../state/gamification.svelte';
  import { orderGames, POPULAR_COUNT, NOT_FEATURED_DAILY } from './order';
  import { appSettings } from '../state/settings.svelte';
  import { nav } from '../state/nav.svelte';
  import { appProfile } from '../state/profile.svelte';
  import type { AppServices } from '../boot/create-services';
  import { IconButton } from '@halo/ui';
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
  import Users from '@lucide/svelte/icons/users';
  import Trophy from '@lucide/svelte/icons/trophy';
  import CoinChip from './CoinChip.svelte';
  import SpinFab from './SpinFab.svelte';
  import ProfileChip from './ProfileChip.svelte';
  import LevelBanner from './LevelBanner.svelte';
  import HomeHero from './HomeHero.svelte';
  import './motion.css';
  import './theme.css';
  import GameCard from './GameCard.svelte';
  import DailyRow from './DailyRow.svelte';
  import DailyChallenges from './DailyChallenges.svelte';
  import ModeSheet from './ModeSheet.svelte';
  import { loadBestScores } from './best-scores';
  import { toShelves } from './categories';
  import CategoryTabs from './CategoryTabs.svelte';
  import { shelfChoice } from './shelf-choice.svelte';
  import { uiFx } from '../ui/feedback';
  import { t } from '../i18n';

  interface Props {
    services: AppServices;
  }

  let { services }: Props = $props();

  const showDebugGames = $derived(import.meta.env.DEV || appSettings.current.debug_enabled);
  const visibleGames = $derived(
    orderGames(
      registry.filter((item) => !item.manifest.debugOnly || showDebugGames),
      { remote: appFlags.gamesOrder, plays: (id) => appGamification.playsOf(id) },
    ),
  );
  /** One tab at a time keeps the screen short. */
  const shelves = $derived(toShelves(visibleGames, POPULAR_COUNT));
  const shelf = $derived(
    shelves.find((item) => item.category === shelfChoice.category) ?? shelves[0],
  );
  const dailyGame = $derived(
    visibleGames.find(
      (item) =>
        item.manifest.status === 'live' &&
        !NOT_FEATURED_DAILY.includes(item.manifest.id) &&
        item.manifest.modes.some((m) => m.id === 'daily'),
    ),
  );

  let bestScores = $state<Record<string, number | null>>({});
  let pickingMode = $state<RegistryEntry | null>(null);

  $effect(() => {
    void appProfile.current.id;
    void loadBestScores(visibleGames, services).then((scores) => (bestScores = scores));
  });

  function open(item: RegistryEntry): void {
    if (offeredModes(item.manifest).length > 1 || item.manifest.levels) {
      uiFx.open();
      pickingMode = item;
    } else nav.openGame(item.manifest.id);
  }
</script>

<div class="launcher-screen">
  <header class="header hs-rise" style:--i="0">
    <ProfileChip />
    <span class="spacer"></span>
    <IconButton label={t('leaderboard.title')} onclick={() => nav.openLeaderboard()}>
      <Trophy size={20} />
    </IconButton>
    <CoinChip />
    <IconButton label={t('p2p.title')} onclick={() => nav.goTo('nearby')}>
      <Users size={20} />
    </IconButton>
    <IconButton label="Settings" onclick={() => nav.goTo('settings')}>
      <SlidersHorizontal size={20} />
    </IconButton>
  </header>

  <main class="content">
    <div class="hs-rise" style:--i="1"><HomeHero /></div>
    <div class="hs-rise" style:--i="2"><LevelBanner /></div>

    {#if dailyGame}
      <div class="hs-rise" style:--i="3">
        <DailyRow onplay={() => nav.openGame(dailyGame.manifest.id, 'daily')} />
      </div>
    {/if}

    <div class="hs-rise" style:--i="4"><DailyChallenges /></div>

    {#if shelf}
      <CategoryTabs
        categories={shelves.map((item) => item.category)}
        selected={shelf.category}
        onpick={(category) => (shelfChoice.category = category)}
      />
      <div class="games-grid">
        {#each shelf.games as item, index (item.manifest.id)}
          <GameCard
            {index}
            manifest={item.manifest}
            bestScore={bestScores[item.manifest.id]}
            onopen={() => open(item)}
          />
        {/each}
      </div>
    {/if}
  </main>

  <SpinFab />

  <ModeSheet
    {services}
    entry={pickingMode}
    onclose={() => (pickingMode = null)}
    onpick={(mode, level) => {
      const id = pickingMode?.manifest.id;
      pickingMode = null;
      if (id) nav.openGame(id, mode, level);
    }}
  />
</div>

<style>
  .launcher-screen {
    /* Home uses more of a tablet than the reading screens: big cards, three to a row. */
    --gutter: max(var(--space-4), calc((100% - 960px) / 2));
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: calc(var(--safe-top) + var(--space-4)) var(--gutter)
      calc(var(--safe-bottom) + var(--space-4));
    overflow-x: hidden;
    overflow-y: auto;
    box-sizing: border-box;
    position: relative;
    background: var(--color-bg);
  }

  .header,
  .content {
    position: relative;
    z-index: 1;
  }

  .header {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-bottom: var(--space-3);
  }

  .spacer {
    flex: 1;
  }

  .content {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .games-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-2);
  }

  /* room at the bottom so the floating spin button never covers a card */
  .games-grid:last-child {
    padding-bottom: 64px;
  }
</style>
