<script lang="ts">
  import { Button } from '@halo/ui';
  import LogIn from '@lucide/svelte/icons/log-in';
  import { parseAddress } from './invite';
  import { t } from '../i18n';

  let { busy, onjoin }: { busy: boolean; onjoin: (host: string, port: number) => void } = $props();
  let text = $state('');
  let invalid = $state(false);

  function submit(): void {
    const parsed = parseAddress(text);
    invalid = parsed === null;
    if (parsed) onjoin(parsed.host, parsed.port);
  }
</script>

<section class="join">
  <h2>{t('p2p.byAddress')}</h2>
  <div class="row">
    <input
      type="text"
      inputmode="url"
      autocapitalize="none"
      autocomplete="off"
      autocorrect="off"
      spellcheck="false"
      placeholder={t('p2p.addressHint')}
      bind:value={text}
      aria-invalid={invalid}
    />
    <Button variant="secondary" size="md" disabled={busy} onclick={submit}>
      <LogIn size={16} aria-hidden="true" />
      {t('p2p.join')}
    </Button>
  </div>
  {#if invalid}<p class="error">{t('p2p.addressInvalid')}</p>{/if}
</section>

<style>
  .join {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  h2 {
    margin: 0;
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .row {
    display: flex;
    gap: var(--space-2);
  }
  input {
    flex: 1;
    min-width: 0;
    font: inherit;
    padding: var(--space-3);
    color: var(--color-text);
    background: var(--color-surface);
    border-radius: var(--radius-md);
    box-shadow: var(--lift), var(--shadow-1);
  }
  input[aria-invalid='true'] {
    box-shadow: inset 0 0 0 2px var(--color-danger);
  }

  .error {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-danger);
  }
</style>
