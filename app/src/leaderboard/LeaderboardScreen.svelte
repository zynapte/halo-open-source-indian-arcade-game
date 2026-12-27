<script lang="ts">
  import { ChipRow } from '@halo/ui';
  import { appFlags } from '../cloud/flags.svelte';
  import { Button, IconButton, Icon } from '@halo/ui';
  import { offeredModes, type AppServices, type CentralRow, type TopRow } from '@halo/game-sdk';
  import { appAuth } from '../cloud/auth.svelte';
  import { registry } from '../registry';
  import { nav } from '../state/nav.svelte';
  import { t } from '../i18n';
  import { loadBoard } from './load';
  import BoardView from './BoardView.svelte';
  import { fromCentral, fromTop, type BoardLine } from './rows';

  interface Props {
    services: AppServices;
  }

  let { services }: Props = $props();

  const LIMIT = 30;
  const games = registry.filter((e) => e.manifest.status === 'live' && !e.manifest.debugOnly);

  /** null = the central leaderboard (all games). */
  let gameId = $state<string | null>(nav.activeGameId);
  let modeId = $state<string | null>(null);
  let central = $state<CentralRow[]>([]);
  let top = $state<TopRow[]>([]);
  let loading = $state(true);
  /** This device's players, or everyone online (needs an account). */
  let scope = $state<'device' | 'online'>('device');
  const online = $derived(scope === 'online');
  const onlineReady = $derived(appAuth.configured && appAuth.user !== null && appFlags.leaderboard);

  const entry = $derived(games.find((g) => g.manifest.id === gameId) ?? null);
  const modes = $derived(entry ? offeredModes(entry.manifest) : []);
  const activeMode = $derived(modeId ?? modes[0]?.id ?? 'normal');
  const me = $derived(services.profileService.active().id);

  /** Scores as the game shows them: plain numbers, or a stopwatch for time-based games. */
  function show(score: number): string {
    if (entry?.manifest.scoring.format !== 'time-ms') return score.toLocaleString();
    const total = Math.floor(score / 10);
    const m = Math.floor(total / 6000);
    const s = Math.floor((total % 6000) / 100);
    return `${m}:${String(s).padStart(2, '0')}.${String(total % 100).padStart(2, '0')}`;
  }

  $effect(() => {
    const query = {
      gameId,
      mode: activeMode,
      direction: entry?.manifest.scoring.direction ?? 'higher',
      limit: LIMIT,
      online,
    };
    if (online && !onlineReady) {
      central = [];
      top = [];
      loading = false;
      return;
    }
    loading = true;
    let live = true;
    void loadBoard(services, query)
      .then((rows) => live && ((top = rows.top), (central = rows.central)))
      .catch(() => {})
      .finally(() => live && (loading = false));
    return () => (live = false);
  });

  /** The row that belongs to the viewer: their local profile on this device, their account online. */
  const mineId = $derived(online ? (appAuth.user?.uid ?? '') : me);

  const lines = $derived<BoardLine[]>(
    gameId === null ? fromCentral(central, (n) => t('leaderboard.runs', { n })) : fromTop(top),
  );
  const higherIsBetter = $derived((entry?.manifest.scoring.direction ?? 'higher') === 'higher');

  const valueOf = (line: BoardLine): string =>
    gameId === null ? t('leaderboard.xp', { n: line.raw.toLocaleString() }) : show(line.raw);

  function pick(id: string | null): void {
    gameId = id;
    modeId = null;
  }
</script>

<div class="board-screen">
  <header class="header">
    <IconButton label="Back" onclick={() => nav.back()}><Icon name="arrow-left" /></IconButton>
    <h1>{t('leaderboard.title')}</h1>
    <div class="spacer"></div>
  </header>

  <ChipRow
    items={[
      { id: 'device', label: t('leaderboard.device') },
      { id: 'online', label: t('leaderboard.online') },
    ]}
    value={scope}
    onpick={(id) => (scope = id)}
  />

  <ChipRow
    kind="tab"
    items={[
      { id: null, label: t('leaderboard.all') },
      ...games.map((g) => ({
        id: g.manifest.id,
        label: g.manifest.name,
        accent: g.manifest.accent,
      })),
    ]}
    value={gameId}
    onpick={pick}
  />

  {#if modes.length > 1}
    <ChipRow
      items={modes.map((m) => ({ id: m.id, label: m.name }))}
      value={activeMode}
      onpick={(id) => (modeId = id)}
    />
  {/if}

  <BoardView {lines} {mineId} value={valueOf} {higherIsBetter} />

  {#if online && !onlineReady}
    <p class="empty">
      {!appAuth.configured
        ? t('leaderboard.notSetUp')
        : !appFlags.leaderboard
          ? t('leaderboard.paused')
          : t('leaderboard.signIn')}
    </p>
    {#if appAuth.configured && appFlags.leaderboard}
      <Button variant="primary" size="md" onclick={() => nav.goTo('settings')}
        >{t('account.signInCta')}</Button
      >
    {/if}
  {:else if !loading && (gameId === null ? central.length === 0 : top.length === 0)}
    <p class="empty">{t('leaderboard.empty')}</p>
  {/if}
</div>

<style>
  .board-screen {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: calc(var(--safe-top) + var(--space-4)) var(--gutter)
      calc(var(--safe-bottom) + var(--space-4));
    overflow-y: auto;
    box-sizing: border-box;
    background: var(--color-bg);
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-lg);
  }

  .spacer {
    width: 44px;
  }

  .empty {
    margin: var(--space-5) 0;
    text-align: center;
    color: var(--color-text-muted);
  }
</style>
