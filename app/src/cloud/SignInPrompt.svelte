<script lang="ts">
  import { Button, Modal, toast } from '@halo/ui';
  import ShieldCheck from '@lucide/svelte/icons/shield-check';
  import { t } from '../i18n';
  import { appAuth } from './auth.svelte';
  import { appMerge } from './merge.svelte';
  import type { Provider } from './native-auth';
  import ProviderButton from './ProviderButton.svelte';
  import { readSnooze, shouldPrompt, snooze } from './prompt';

  let { active }: { active: boolean } = $props();

  let shown = $state(false);
  let open = $state(false);

  // Once the home screen is showing, ask a guest to sign in (at most once per launch, not again for 3 days after "Not now").
  $effect(() => {
    if (open || !active || appMerge.offer) return;
    const ask = shouldPrompt({
      signedIn: appAuth.user !== null,
      authReady: appAuth.ready,
      providers: appAuth.providers.length,
      snoozedUntil: readSnooze(),
      now: Date.now(),
      shownThisSession: shown,
    });
    if (ask) {
      shown = true;
      open = true;
    }
  });

  function later(): void {
    snooze(Date.now());
    open = false;
  }

  async function signIn(provider: Provider): Promise<void> {
    open = false;
    if (await appAuth.signIn(provider)) return;
    if (appAuth.errorCode) toast.show(`${t('account.failed')} (${appAuth.errorCode})`);
  }
</script>

<Modal {open} title={t('prompt.title')} onclose={later}>
  <div class="content">
    <span class="badge"><ShieldCheck size={34} aria-hidden="true" /></span>
    <p>{t('prompt.body')}</p>
    <div class="buttons">
      {#each appAuth.providers as provider (provider)}
        <ProviderButton {provider} disabled={appAuth.busy} onclick={() => signIn(provider)} />
      {/each}
      <Button variant="ghost" size="md" onclick={later}>{t('prompt.later')}</Button>
    </div>
  </div>
</Modal>

<style>
  .content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-4);
    text-align: center;
  }

  .badge {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-surface-2);
    color: var(--color-accent);
    box-shadow: var(--lift), var(--shadow-1);
  }

  p {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-text);
    line-height: 1.45;
  }

  .buttons {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    width: 100%;
  }
</style>
