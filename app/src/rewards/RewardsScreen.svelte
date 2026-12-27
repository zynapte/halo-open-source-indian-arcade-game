<script lang="ts">
  import { IconButton, Icon } from '@halo/ui';
  import { appRewards } from '../state/rewards.svelte';
  import { nav } from '../state/nav.svelte';
  import { t } from '../i18n';
  import SeasonCard from './SeasonCard.svelte';
  import SpinWheel from './SpinWheel.svelte';
</script>

<div class="rewards-screen">
  <header class="header">
    <IconButton label="Back" onclick={() => nav.back()}><Icon name="arrow-left" /></IconButton>
    <h1>{t('rewards.title')}</h1>
    <div class="spacer"></div>
  </header>

  <section class="wheel">
    <SpinWheel spins={appRewards.spins} onspin={() => appRewards.spin()} />
    <p class="hint">{t('rewards.howTo')}</p>
  </section>

  <SeasonCard />
</div>

<style>
  .rewards-screen {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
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

  .wheel {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-5) var(--space-4);
  }

  .hint {
    margin: 0;
    text-align: center;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }
</style>
