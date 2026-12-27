<script lang="ts">
  import { nav } from '../state/nav.svelte';
  import { appSettings } from '../state/settings.svelte';
  import { Button, IconButton, toast, Icon } from '@halo/ui';
  import { openExternal } from '@halo/services';
  import { t } from '../i18n';
  import CreditsList from './CreditsList.svelte';

  const COMPANY = 'Zynapte Technologies Private Limited';
  const PRIVACY_URL = 'https://www.zynapte.com/privacy';

  let pressTimer: ReturnType<typeof setTimeout> | null = null;

  function handleVersionDown(): void {
    pressTimer = setTimeout(() => {
      const next = !appSettings.current.debug_enabled;
      void appSettings.set('debug_enabled', next);
      toast.show(next ? 'Debug mode enabled' : 'Debug mode disabled');
    }, 1500);
  }

  function handleVersionUp(): void {
    if (pressTimer !== null) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  }
</script>

<div class="about-screen">
  <header class="header">
    <IconButton label="Back" onclick={() => nav.back()}>
      <Icon name="arrow-left" />
    </IconButton>
    <h1>{t('settings.about')}</h1>
    <div style="width: 44px;"></div>
  </header>

  <main class="content">
    <div class="brand">
      <div class="logo"><Icon name="game" size={44} /></div>
      <h2>Nukkad Arcade</h2>
      <p
        class="version"
        onpointerdown={handleVersionDown}
        onpointerup={handleVersionUp}
        onpointerleave={handleVersionUp}
      >
        {t('about.version', { version: __APP_VERSION__ })}
      </p>
      <p class="developer">{t('about.developedBy', { company: COMPANY })}</p>
      <p class="ai-note">{t('about.aiGenerated')}</p>
    </div>

    <div class="card privacy-card">
      <h3>Privacy Policy</h3>
      <p>{t('settings.privacy')}</p>
      <Button variant="secondary" size="md" onclick={() => void openExternal(PRIVACY_URL)}>
        zynapte.com/privacy
      </Button>
    </div>

    <CreditsList />

    <p class="company">&copy; {new Date().getFullYear()} {COMPANY}</p>
  </main>
</div>

<style>
  .about-screen {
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
    margin-bottom: var(--space-5);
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

  .brand {
    text-align: center;
    margin: var(--space-4) 0;
  }

  .logo {
    font-size: 64px;
    margin-bottom: var(--space-2);
  }

  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-2xl);
  }

  .version {
    margin-top: var(--space-1);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
    cursor: pointer;
    user-select: none;
  }

  .card {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-4);
    box-shadow: var(--lift), var(--shadow-1);
  }

  .card h3 {
    margin: 0 0 var(--space-2);
    font-size: var(--text-md);
    color: var(--color-text);
  }

  .card p {
    margin: 0 0 var(--space-1);
    font-size: var(--text-sm);
    color: var(--color-text);
  }

  .developer {
    margin: var(--space-2) 0 0;
    font-size: var(--text-sm);
    color: var(--color-text);
    font-weight: 600;
  }

  .ai-note {
    margin: var(--space-1) 0 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .company {
    margin: var(--space-2) 0 0;
    text-align: center;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
