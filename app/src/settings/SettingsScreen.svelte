<script lang="ts">
  import { nav } from '../state/nav.svelte';
  import { appSettings } from '../state/settings.svelte';
  import type { AppServices } from '../boot/create-services';
  import { IconButton, Slider, Toggle, Button, Modal, toast, Icon } from '@halo/ui';
  import AccountCard from './AccountCard.svelte';
  import DebugPanel from './DebugPanel.svelte';
  import NotificationsCard from './NotificationsCard.svelte';
  import LanguagePicker from './LanguagePicker.svelte';
  import ThemePicker from './ThemePicker.svelte';
  import { t } from '../i18n';

  interface Props {
    services: AppServices;
  }

  let { services }: Props = $props();

  let showResetModal = $state(false);

  async function handleResetData(): Promise<void> {
    await services.resetAll();
    showResetModal = false;
    toast.show(t('settings.resetSuccess'));
    nav.goTo('launcher');
  }
</script>

<div class="settings-screen">
  <header class="header">
    <IconButton label="Back" onclick={() => nav.back()}>
      <Icon name="arrow-left" />
    </IconButton>
    <h1>{t('settings.title')}</h1>
    <div style="width: 44px;"></div>
  </header>

  <main class="content">
    <section class="section">
      <h2 class="section-title">{t('account.title')}</h2>
      <div class="card"><AccountCard /></div>
    </section>

    <section class="section">
      <h2 class="section-title">{t('settings.notifications')}</h2>
      <div class="card"><NotificationsCard /></div>
    </section>

    <!-- Sound Section -->
    <section class="section">
      <h2 class="section-title">{t('settings.sound')}</h2>
      <div class="card">
        <Slider
          label={t('settings.musicVolume')}
          value={appSettings.current.music_volume}
          onchange={(v) => appSettings.set('music_volume', v)}
        />
        <Slider
          label={t('settings.sfxVolume')}
          value={appSettings.current.sfx_volume}
          onchange={(v) => appSettings.set('sfx_volume', v)}
        />
      </div>
    </section>

    <!-- Feel Section -->
    <section class="section">
      <h2 class="section-title">{t('settings.feel')}</h2>
      <div class="card">
        <Toggle
          label={t('settings.haptics')}
          checked={appSettings.current.haptics_enabled}
          onchange={(v) => appSettings.set('haptics_enabled', v)}
        />
        <Toggle
          label={t('settings.reduceMotion')}
          checked={appSettings.current.reduce_motion === 'on'}
          onchange={(v) => appSettings.set('reduce_motion', v ? 'on' : 'off')}
        />
      </div>
    </section>

    <!-- Appearance and language -->
    <section class="section">
      <h2 class="section-title">{t('settings.appearance')}</h2>
      <div class="card">
        <ThemePicker />
      </div>
    </section>

    <section class="section">
      <h2 class="section-title">{t('settings.language')}</h2>
      <div class="card">
        <LanguagePicker />
      </div>
    </section>

    <!-- Profiles Link -->
    <section class="section">
      <h2 class="section-title">{t('settings.profiles')}</h2>
      <button type="button" class="card clickable" onclick={() => nav.goTo('profiles')}>
        <span>{t('settings.manageProfiles')}</span>
        <Icon name="chevron-right" size={18} />
      </button>
    </section>

    <!-- Data Section -->
    <section class="section">
      <h2 class="section-title">{t('settings.data')}</h2>
      <div class="card">
        <Button variant="danger" size="md" onclick={() => (showResetModal = true)}>
          {t('settings.resetData')}
        </Button>
      </div>
    </section>

    <!-- About Section -->
    <section class="section">
      <button type="button" class="card clickable" onclick={() => nav.goTo('about')}>
        <span>{t('settings.about')}</span>
        <Icon name="chevron-right" size={18} />
      </button>
    </section>

    <!-- Debug Panel if enabled -->
    {#if appSettings.current.debug_enabled}
      <DebugPanel onReset={() => (showResetModal = true)} />
    {/if}
  </main>

  <Modal
    open={showResetModal}
    title={t('settings.resetData')}
    onclose={() => (showResetModal = false)}
  >
    <p>{t('settings.resetConfirm')}</p>
    {#snippet actions()}
      <Button variant="ghost" size="md" onclick={() => (showResetModal = false)}>
        {t('common.cancel')}
      </Button>
      <Button variant="danger" size="md" onclick={handleResetData}>
        {t('common.confirm')}
      </Button>
    {/snippet}
  </Modal>
</div>

<style>
  .settings-screen {
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: calc(var(--safe-top) + var(--space-4)) var(--gutter)
      calc(var(--safe-bottom) + var(--space-4));
    overflow-y: auto;
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-4);
  }

  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-xl);
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .section {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .section-title {
    margin: 0;
    font-size: var(--text-xs);
    font-weight: 700;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .card {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .clickable {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    cursor: pointer;
    font-weight: 500;
    font-family: inherit;
    font-size: var(--text-md);
    color: var(--color-text);
    width: 100%;
    text-align: left;
  }
</style>
