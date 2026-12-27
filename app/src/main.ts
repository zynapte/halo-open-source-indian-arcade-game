import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@halo/ui/tokens.css';
import '@halo/ui/global.css';

import { mount } from 'svelte';
import App from './App.svelte';
import { createServices } from './boot/create-services';
import { appSettings } from './state/settings.svelte';
import { setLocale } from './i18n';
import { appProfile } from './state/profile.svelte';
import { appGamification } from './state/gamification.svelte';
import { installPressFeedback, uiFx } from './ui/feedback';
import { appP2P } from './state/p2p.svelte';
import { appCloud } from './cloud/cloud.svelte';
import { startTelemetry } from './telemetry/start';
import { initCentral } from './state/central';
import { appCoins } from './state/coins.svelte';
import { appRewards } from './state/rewards.svelte';
import { appLives } from './state/lives.svelte';
import { appLivesMode } from './state/lives-mode.svelte';
import { enableNotificationsOnInstall } from './telemetry/permissions';
import { nav } from './state/nav.svelte';
import { adService } from './ads/ad-service';
import { installNativeAds } from './ads/admob-provider';
import type { AppServices } from '@halo/game-sdk';

/** Browsers only allow audio after a gesture: unlock on the first touch or click. */
function unlockAudioOnFirstGesture(services: AppServices): void {
  const events = ['pointerdown', 'touchend'] as const;
  const unlock = (): void => {
    services.audioService.unlock();
    events.forEach((name) => window.removeEventListener(name, unlock));
  };
  events.forEach((name) => window.addEventListener(name, unlock, { passive: true }));
}

/** Mute while hidden; the game screen separately pauses the running game. */
function muteWhenHidden(services: AppServices): void {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) services.audioService.suspend();
    else services.audioService.resumeContext();
  });
}

/** Dev builds only: `?lang=bn&theme=light` pick a language and theme without touching saved settings. */
async function devOverrides(): Promise<void> {
  const query = new URLSearchParams(location.search);
  const lang = query.get('lang');
  const theme = query.get('theme');
  if (lang) await appSettings.set('language', lang);
  if (theme === 'dark' || theme === 'light') await appSettings.set('theme', theme);
}

async function bootstrap(): Promise<void> {
  const services = await createServices();
  appSettings.init(services.settingsService);
  if (import.meta.env.DEV) await devOverrides();
  await setLocale(appSettings.current.language);
  services.settingsService.subscribe(() => services.audioService.updateVolumes());
  await appProfile.init(services.profileService);
  await appGamification.init(services);
  initCentral(services);
  await appCoins.init(services);
  await appRewards.init(services);
  await appLives.init(services);
  await appLivesMode.init(services);
  try {
    startTelemetry();
  } catch (error) {
    console.warn('telemetry unavailable', error); // never stop the app from opening
  }
  // A brand-new install gets notifications on by default, after the system permission prompt.
  if (appLives.newInstall) void enableNotificationsOnInstall();
  // The online side is optional and never holds up start-up.
  void appCloud.init(services);
  appP2P.init(services);
  uiFx.init(services);
  installPressFeedback();
  installNativeAds((provider) => adService.setProvider(provider));
  // The first 7 days (the unlimited-lives welcome week) are ad-free.
  adService.setAdFree(() => appLives.trialLeft > 0);
  nav.initHistory();
  unlockAudioOnFirstGesture(services);
  muteWhenHidden(services);

  const root = document.getElementById('app');
  if (root) mount(App, { target: root, props: { services } });
}

void bootstrap();
