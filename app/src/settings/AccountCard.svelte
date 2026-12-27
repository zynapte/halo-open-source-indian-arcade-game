<script lang="ts">
  import { appFlags } from '../cloud/flags.svelte';
  import { Button, Modal, toast } from '@halo/ui';
  import UserRound from '@lucide/svelte/icons/user-round';
  import { nicknameFor } from '../boot/nickname';
  import { appAuth } from '../cloud/auth.svelte';
  import { appCloud } from '../cloud/cloud.svelte';
  import type { Provider } from '../cloud/native-auth';
  import ProviderButton from '../cloud/ProviderButton.svelte';
  import { t } from '../i18n';

  async function signIn(provider: Provider): Promise<void> {
    if (await appAuth.signIn(provider)) return;
    if (appAuth.errorCode) toast.show(`${t('account.failed')} (${appAuth.errorCode})`);
  }

  let confirming = $state(false);

  async function remove(): Promise<void> {
    confirming = false;
    const result = await appCloud.deleteAccount();
    if (result === 'deleted') toast.show(t('account.deleted'));
    else if (result === 'failed') toast.show(t('account.deleteFailed'));
  }
</script>

<section class="account">
  <div class="who">
    <span class="icon"><UserRound size={22} aria-hidden="true" /></span>
    {#if appAuth.user}
      <div class="text">
        <strong
          >{t('account.signedIn', {
            name: appAuth.user.name || nicknameFor(appAuth.user.uid),
          })}</strong
        >
        <small>{t('account.syncing')}</small>
      </div>
    {:else}
      <div class="text">
        <strong>{t('account.guest')}</strong>
        <small>{t('account.guestDesc')}</small>
      </div>
    {/if}
  </div>

  {#if appAuth.user}
    <Button variant="ghost" size="md" onclick={() => void appAuth.signOut()}>
      {t('account.signOut')}
    </Button>
    <Button variant="ghost" size="md" disabled={appAuth.busy} onclick={() => (confirming = true)}>
      {t('account.delete')}
    </Button>
  {:else if appAuth.providers.length > 0}
    {#each appAuth.providers as provider (provider)}
      <ProviderButton {provider} disabled={appAuth.busy} onclick={() => signIn(provider)} />
    {/each}
  {:else}
    <small class="note"
      >{appAuth.configured && !appFlags.login
        ? t('account.paused')
        : t('account.unavailable')}</small
    >
  {/if}
</section>

<Modal open={confirming} title={t('account.delete')} onclose={() => (confirming = false)}>
  <p>{t('account.deleteConfirm')}</p>
  {#snippet actions()}
    <Button variant="ghost" size="md" onclick={() => (confirming = false)}>
      {t('common.cancel')}
    </Button>
    <Button variant="danger" size="md" onclick={() => void remove()}>{t('account.delete')}</Button>
  {/snippet}
</Modal>

<style>
  .account {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .who {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .icon {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--color-surface-2);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-accent);
    flex: none;
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  small {
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }

  .note {
    text-align: center;
  }
</style>
