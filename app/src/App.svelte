<script lang="ts">
  import { nav } from './state/nav.svelte';
  import type { AppServices } from './boot/create-services';
  import Launcher from './launcher/Launcher.svelte';
  import GameScreen from './game/GameScreen.svelte';
  import SettingsScreen from './settings/SettingsScreen.svelte';
  import AboutScreen from './settings/AboutScreen.svelte';
  import NearbyScreen from './nearby/NearbyScreen.svelte';
  import BadgesScreen from './badges/BadgesScreen.svelte';
  import ShopScreen from './shop/ShopScreen.svelte';
  import RewardsScreen from './rewards/RewardsScreen.svelte';
  import LeaderboardScreen from './leaderboard/LeaderboardScreen.svelte';
  import ProfilesScreen from './profiles/ProfilesScreen.svelte';
  import { Toast } from '@halo/ui';
  import MergeDialog from './cloud/MergeDialog.svelte';
  import SignInPrompt from './cloud/SignInPrompt.svelte';
  import { trackScreen } from './telemetry/analytics';
  import { uiFx } from './ui/feedback';
  import SplashScreen from './splash/SplashScreen.svelte';
  import StreakReveal from './splash/StreakReveal.svelte';
  import { appLives } from './state/lives.svelte';

  interface Props {
    services: AppServices;
  }

  let { services }: Props = $props();

  // Cold start: the animated logo, then the daily streak the first time the app opens each day.
  // `?nosplash` (dev builds only) skips the intro so screenshots and tests reach the home screen.
  const skipIntro = import.meta.env.DEV && location.search.includes('nosplash');
  let intro = $state<'splash' | 'streak' | 'done'>(skipIntro ? 'done' : 'splash');
  function afterSplash(): void {
    intro = appLives.shouldShowStreak ? 'streak' : 'done';
  }
  function afterStreak(): void {
    appLives.markStreakSeen();
    intro = 'done';
  }

  // A regal cue whenever the screen changes: a swell into games, a chime everywhere else.
  let lastScreen = nav.screen;
  $effect(() => {
    const screen = nav.screen;
    if (screen === lastScreen) return;
    lastScreen = screen;
    trackScreen(screen);
    if (screen === 'game') uiFx.start();
    else uiFx.nav();
  });
</script>

<div class="app-root">
  {#if nav.screen === 'launcher'}
    <div class="screen-view">
      <Launcher {services} />
    </div>
  {:else if nav.screen === 'game' && nav.activeGameId}
    <div class="screen-view">
      <GameScreen gameId={nav.activeGameId} {services} />
    </div>
  {:else if nav.screen === 'settings'}
    <div class="screen-view">
      <SettingsScreen {services} />
    </div>
  {:else if nav.screen === 'about'}
    <div class="screen-view">
      <AboutScreen />
    </div>
  {:else if nav.screen === 'nearby'}
    <div class="screen-view">
      <NearbyScreen {services} />
    </div>
  {:else if nav.screen === 'badges'}
    <div class="screen-view">
      <BadgesScreen {services} />
    </div>
  {:else if nav.screen === 'rewards'}
    <div class="screen-view">
      <RewardsScreen />
    </div>
  {:else if nav.screen === 'leaderboard'}
    <div class="screen-view">
      <LeaderboardScreen {services} />
    </div>
  {:else if nav.screen === 'shop'}
    <div class="screen-view">
      <ShopScreen />
    </div>
  {:else if nav.screen === 'profiles'}
    <div class="screen-view">
      <ProfilesScreen />
    </div>
  {/if}

  <Toast />
  <MergeDialog />
  <SignInPrompt active={intro === 'done' && nav.screen === 'launcher'} />
  {#if intro === 'splash'}
    <SplashScreen ondone={afterSplash} />
  {:else if intro === 'streak'}
    <StreakReveal ondone={afterStreak} />
  {/if}
</div>

<style>
  .app-root {
    width: 100%;
    height: 100%;
    position: relative;
    overflow: hidden;
    background: var(--color-bg);
  }

  .screen-view {
    width: 100%;
    height: 100%;
    animation: screenEnter var(--motion-base) var(--ease-out);
  }

  @keyframes screenEnter {
    from {
      opacity: 0;
      transform: scale(0.98);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
</style>
