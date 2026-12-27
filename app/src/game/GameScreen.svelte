<script lang="ts">
  import { onMount, onDestroy, untrack } from 'svelte';
  import type { SessionState } from '@halo/game-host';
  import type { GameResult } from '@halo/game-sdk';
  import { offeredModes } from '@halo/game-sdk';
  import { registry } from '../registry';
  import { nav } from '../state/nav.svelte';
  import { appProfile } from '../state/profile.svelte';
  import type { RunReward } from '../state/gamification.svelte';
  import { getInRunLevel } from '@halo/game-utils';
  import type { AppServices } from '../boot/create-services';
  import { createSessionController } from './session-controller.svelte';
  import { shareBadge } from '../badges/share-badge';
  import OutOfLivesOverlay from './OutOfLivesOverlay.svelte';
  import GameHud from './GameHud.svelte';
  import ResumePrompt from './ResumePrompt.svelte';
  import QuitConfirm from './QuitConfirm.svelte';
  import ErrorOverlay from './ErrorOverlay.svelte';
  import GameOverOverlay from './GameOverOverlay.svelte';
  import LoadingOverlay from './LoadingOverlay.svelte';
  import PauseOverlay from './PauseOverlay.svelte';
  import { finishRun } from './run-coins';
  import { appLivesMode } from '../state/lives-mode.svelte';
  import RelaxedOffer from './RelaxedOffer.svelte';
  import { boardIdFor } from '@halo/game-utils';

  interface Props {
    gameId: string;
    services: AppServices;
  }

  let { gameId, services }: Props = $props();

  let rootEl: HTMLDivElement;
  const entry = registry.find((item) => item.manifest.id === gameId);
  const mode =
    nav.activeMode ?? (entry ? offeredModes(entry.manifest)[0]?.id : undefined) ?? 'normal';
  // Props never change while this screen is mounted, so reading them once is intended.
  const { controller, scores } = untrack(() => ({
    controller: entry
      ? createSessionController(entry, mode, services, nav.activeLevel ?? undefined)
      : null,
    scores: entry ? services.scoresFactory(gameId, entry.manifest.scoring.direction) : null,
  }));
  const view = controller;
  let best = $state<number | null>(null);
  let reward = $state<RunReward | null>(null);
  let recordedResult: unknown = null;
  let completedChallenges = $state(0);
  /** Level the player keeps failing, when the "Switch to Relaxed?" offer is showing. */
  let relaxedOfferLevel = $state<number | null>(null);
  /** Coins paid for the finished run (and level-up extras). */
  let coinsEarned = $state(0);
  const inRunLevel = $derived(getInRunLevel(gameId, view?.snapshot.score ?? 0));
  let lastNotifiedLevel = $state(1);
  let showLevelToast = $state(false);

  $effect(() => {
    const lvl = inRunLevel.level;
    const isPlaying = view?.snapshot.state === 'playing';
    if (isPlaying && lvl > lastNotifiedLevel) {
      lastNotifiedLevel = lvl;
      showLevelToast = true;
      services.hapticsService.play('success');
      const timer = setTimeout(() => (showLevelToast = false), 2200);
      return () => clearTimeout(timer);
    } else if (!isPlaying && view?.snapshot.state !== 'gameover') {
      lastNotifiedLevel = 1;
      showLevelToast = false;
    }
  });

  /** Count the attempt, then pay out XP and coins for a run that just ended. */
  function settleResult(res: GameResult): void {
    if (!view) return;
    relaxedOfferLevel = appLivesMode.noteResult(gameId, entry?.manifest.lives, res) ?? null;
    completedChallenges = finishRun(
      {
        gameId,
        mode,
        livesMode: view.snapshot.livesMode,
        score: res.score,
        durationMs: res.durationMs ?? 0,
        isPersonalBest: view.snapshot.isPersonalBest,
        direction: entry?.manifest.scoring.direction ?? 'higher',
      },
      (out) => {
        reward = out.reward;
        coinsEarned = out.coins;
      },
    );
  }

  $effect(() => {
    const state: SessionState | undefined = view?.snapshot.state;
    if (state === 'gameover') {
      void scores
        ?.best(boardIdFor(mode, view?.snapshot.livesMode ?? 'standard') ?? mode)
        .then((value) => (best = value));
      const res = view?.snapshot.lastResult;
      if (res && res !== recordedResult) {
        recordedResult = res;
        settleResult(res);
      }
    } else {
      reward = null;
      coinsEarned = 0;
      recordedResult = null;
      completedChallenges = 0;
    }
  });

  onMount(() => {
    if (!controller) return nav.home();
    void controller.mount(rootEl);
  });
  onDestroy(() => void controller?.dispose());

  function share(): void {
    if (!entry || !view) return;
    const modeName = entry.manifest.modes.find((item) => item.id === mode)?.name ?? mode;
    void services.shareService.shareScore({
      score: view.snapshot.score,
      gameName: entry.manifest.name,
      mode: modeName,
      isPersonalBest: view.snapshot.isPersonalBest,
      nickname: appProfile.current.nickname,
      accent: entry.manifest.accent,
    });
  }
</script>

<div class="game-screen" data-theme="dark">
  <div bind:this={rootEl} class="game-root" data-silent></div>

  {#if controller && view}
    {@const state = view.snapshot.state}
    {#if state === 'playing'}
      <GameHud
        score={view.snapshot.score}
        {inRunLevel}
        showToast={showLevelToast}
        onpause={controller.pause}
        {gameId}
      />
    {/if}

    {#if state === 'loading'}
      <LoadingOverlay title={entry?.manifest.name ?? ''} />
    {:else if state === 'ready' && view.snapshot.savedStateAvailable}
      <ResumePrompt
        manifest={entry?.manifest}
        savedMode={view.snapshot.savedRunMode}
        targetMode={controller.mode}
        onContinue={() => controller.start(true)}
        onNewRun={() => controller.start(false)}
      />
    {:else if state === 'paused'}
      <PauseOverlay
        onResume={controller.resume}
        onRestart={controller.restart}
        onQuit={() => (view.confirmQuit = true)}
        settingsOpen={view.settingsOpen}
        onSettingsToggle={(open) => (view.settingsOpen = open)}
      />
    {:else if state === 'gameover'}
      <GameOverOverlay
        score={view.snapshot.score}
        isPersonalBest={view.snapshot.isPersonalBest}
        {best}
        {reward}
        {inRunLevel}
        {gameId}
        gameName={entry?.manifest.name ?? ''}
        onShareBadge={(badge, subtitle) => void shareBadge(services, badge, subtitle)}
        {completedChallenges}
        coins={coinsEarned}
        onCelebrate={() => services.hapticsService.play('success')}
        accent={entry?.manifest.accent ?? '#7C5CFF'}
        onRetry={controller.newGame}
        canRevive={view.snapshot.canRevive}
        onRevive={controller.revive}
        onShare={share}
        onHome={controller.quit}
        onLeaderboard={() => nav.openLeaderboard(gameId)}
      />
    {:else if state === 'error'}
      <ErrorOverlay message={view.snapshot.errorMessage} onBack={controller.quit} />
    {/if}

    <RelaxedOffer {gameId} level={relaxedOfferLevel} onclose={() => (relaxedOfferLevel = null)} />

    {#if view.pendingRun}
      <OutOfLivesOverlay {gameId} ongranted={controller.livesGranted} onhome={controller.quit} />
    {/if}

    <QuitConfirm
      open={view.confirmQuit}
      onclose={() => (view.confirmQuit = false)}
      onquit={controller.quit}
    />
  {/if}
</div>

<style>
  .game-screen {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--color-bg);
  }
  .game-root {
    position: absolute;
    inset: 0;
    max-width: calc(100dvh * 0.8); /* portrait-shaped games on landscape tablets */
    margin-inline: auto;
  }
</style>
