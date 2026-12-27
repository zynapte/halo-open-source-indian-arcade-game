<script lang="ts">
  import { Button, Modal } from '@halo/ui';
  import Smartphone from '@lucide/svelte/icons/smartphone';
  import UserRound from '@lucide/svelte/icons/user-round';
  import { t } from '../i18n';
  import { appMerge } from './merge.svelte';
  import { levelOf, type Progress } from './merge';

  const stats = (p: Progress): string =>
    t('merge.stats', {
      level: levelOf(p),
      coins: p.coins.toLocaleString(),
      xp: p.xp.toLocaleString(),
    });
</script>

<Modal open={appMerge.offer !== null} title={t('merge.title')} onclose={() => {}}>
  {#if appMerge.offer}
    <p class="lead">{t('merge.body')}</p>
    <div class="choices">
      <button type="button" class="choice" onclick={() => appMerge.answer('device')}>
        <span class="icon"><Smartphone size={22} aria-hidden="true" /></span>
        <span class="text">
          <strong>{t('merge.device')}</strong>
          <small>{stats(appMerge.offer.device)}</small>
          <em>{t('merge.keepDevice')}</em>
        </span>
      </button>
      <button type="button" class="choice" onclick={() => appMerge.answer('account')}>
        <span class="icon"><UserRound size={22} aria-hidden="true" /></span>
        <span class="text">
          <strong>{t('merge.account')}</strong>
          <small>{stats(appMerge.offer.account)}</small>
          <em>{t('merge.keepAccount')}</em>
        </span>
      </button>
    </div>
    <p class="note">{t('merge.note')}</p>
  {/if}
  {#snippet actions()}
    <Button variant="secondary" size="md" onclick={() => appMerge.answer('cancel')}>
      {t('merge.cancel')}
    </Button>
  {/snippet}
</Modal>

<style>
  .lead {
    margin: 0 0 var(--space-3);
    font-size: var(--text-sm);
    color: var(--color-text);
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .choice {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    padding: var(--space-3);
    text-align: left;
    font: inherit;
    color: var(--color-text);
    background: var(--color-surface-2, var(--color-surface));
    border: 0;
    border-radius: var(--radius-md);
    cursor: pointer;
  }
  .icon {
    display: flex;
    color: var(--color-accent);
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  small {
    color: var(--color-text-muted);
  }
  em {
    font-style: normal;
    font-weight: 700;
    color: var(--color-accent);
    font-size: var(--text-sm);
  }
  .note {
    margin: var(--space-3) 0 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
