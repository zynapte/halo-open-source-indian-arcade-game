<script lang="ts">
  import LogIn from '@lucide/svelte/icons/log-in';
  import { t } from '../i18n';
  import type { Provider } from './native-auth';

  let {
    provider,
    disabled = false,
    onclick,
  }: { provider: Provider; disabled?: boolean; onclick: () => void } = $props();

  const LABELS: Record<Provider, string> = { google: 'account.google', apple: 'account.apple' };
</script>

<button type="button" class="provider provider-{provider}" {disabled} {onclick}>
  <LogIn size={20} aria-hidden="true" />
  <span>{t(LABELS[provider])}</span>
</button>

<style>
  .provider {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 52px;
    padding: 0 var(--space-5);
    border-radius: var(--radius-md);
    font-family: var(--font-ui);
    font-size: var(--text-md);
    font-weight: 700;
    letter-spacing: 0.2px;
    cursor: pointer;
    transition:
      transform var(--motion-fast) var(--ease-out),
      opacity var(--motion-fast),
      filter var(--motion-fast);
  }

  .provider:active:not(:disabled) {
    transform: scale(0.97);
  }

  .provider:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Google red (#DB4437) with white text. */
  .provider-google {
    background: #db4437;
    color: #fff;
  }

  .provider-apple {
    background: var(--fill-3);
    color: var(--color-text);
    box-shadow: var(--lift), var(--shadow-1);
  }
</style>
