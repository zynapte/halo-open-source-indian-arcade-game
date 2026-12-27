<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import { appSettings } from '../state/settings.svelte';
  import { LOCALES, SYSTEM_LOCALE, currentLocale, isBetaLocale, t } from '../i18n';

  const chosen = $derived(appSettings.current.language);
  const choose = (code: string): void => void appSettings.set('language', code);
</script>

<ul class="list" role="radiogroup" aria-label={t('settings.language')}>
  <li>
    <button
      type="button"
      role="radio"
      aria-checked={chosen === SYSTEM_LOCALE}
      class:active={chosen === SYSTEM_LOCALE}
      onclick={() => choose(SYSTEM_LOCALE)}
    >
      <span class="name">{t('theme.system')}</span>
      {#if chosen === SYSTEM_LOCALE}<Check size={18} aria-hidden="true" />{/if}
    </button>
  </li>
  {#each LOCALES as locale (locale.code)}
    <li>
      <button
        type="button"
        role="radio"
        aria-checked={chosen === locale.code}
        class:active={chosen === locale.code}
        onclick={() => choose(locale.code)}
      >
        <span class="name">{locale.native}</span>
        <span class="en">{locale.name}</span>
        {#if isBetaLocale(locale.code)}<span class="beta">{t('settings.beta')}</span>{/if}
        {#if chosen === locale.code}<Check size={18} aria-hidden="true" />{/if}
      </button>
    </li>
  {/each}
</ul>
<p class="hint">{t('settings.languageHint')} ({currentLocale().toUpperCase()})</p>

<style>
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  button {
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 46px;
    padding: 0 var(--space-3);
    border-radius: var(--radius-sm);
    font: inherit;
    color: var(--color-text);
    background: transparent;
    cursor: pointer;
    text-align: left;
  }
  button.active {
    background: var(--fill-2);
    color: var(--color-text);
  }
  .name {
    font-weight: 700;
  }
  .en {
    flex: 1;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .beta {
    padding: 1px 7px;
    border-radius: var(--radius-sm);
    background: var(--fill-2);
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  button.active :global(svg) {
    margin-left: auto;
    color: var(--color-success);
  }
  .hint {
    margin: var(--space-2) var(--space-3) 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
