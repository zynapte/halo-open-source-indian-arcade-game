<script lang="ts">
  import Monitor from '@lucide/svelte/icons/monitor';
  import Moon from '@lucide/svelte/icons/moon';
  import Sun from '@lucide/svelte/icons/sun';
  import { appSettings } from '../state/settings.svelte';
  import { t } from '../i18n';

  const OPTIONS = [
    { value: 'system', icon: Monitor, label: 'theme.system' },
    { value: 'dark', icon: Moon, label: 'theme.dark' },
    { value: 'light', icon: Sun, label: 'theme.light' },
  ] as const;
</script>

<div class="seg" role="radiogroup" aria-label={t('settings.theme')}>
  {#each OPTIONS as option (option.value)}
    {@const Icon = option.icon}
    <button
      type="button"
      role="radio"
      aria-checked={appSettings.current.theme === option.value}
      class:active={appSettings.current.theme === option.value}
      onclick={() => void appSettings.set('theme', option.value)}
    >
      <Icon size={16} aria-hidden="true" />
      <span>{t(option.label)}</span>
    </button>
  {/each}
</div>

<style>
  .seg {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
    padding: 0;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 42px;
    border-radius: calc(var(--radius-md) - 4px);
    font: inherit;
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-text-muted);
    background: transparent;
    cursor: pointer;
    transition:
      background var(--motion-fast),
      color var(--motion-fast);
  }
  button.active {
    background: var(--gradient-green);
    color: #fff;
  }
</style>
