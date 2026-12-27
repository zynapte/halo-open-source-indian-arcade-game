<script lang="ts">
  import { Button } from '@halo/ui';
  import Router from '@lucide/svelte/icons/router';
  import Share2 from '@lucide/svelte/icons/share-2';
  import RefreshCw from '@lucide/svelte/icons/refresh-cw';
  import { generalInvite } from '@halo/services';
  import type { AppServices } from '../boot/create-services';
  import { appProfile } from '../state/profile.svelte';
  import { appP2P } from '../state/p2p.svelte';
  import { shareInvite } from './invite';
  import { t } from '../i18n';

  let { services }: { services: AppServices } = $props();
  let checking = $state(false);

  async function recheck(): Promise<void> {
    checking = true;
    await appP2P.checkNetwork();
    checking = false;
  }
</script>

<section class="card hs-glass">
  <div class="icon"><Router size={26} aria-hidden="true" /></div>
  <h2>{t('p2p.bring.title')}</h2>
  <p class="lead">{t('p2p.bring.body')}</p>
  <ol>
    <li>{t('p2p.bring.step1')}</li>
    <li>{t('p2p.bring.step2')}</li>
    <li>{t('p2p.bring.step3')}</li>
  </ol>
  <Button
    variant="primary"
    size="lg"
    onclick={() => void shareInvite(services, generalInvite(appProfile.current.nickname))}
  >
    <Share2 size={18} aria-hidden="true" />
    {t('p2p.bring.share')}
  </Button>
  <Button variant="secondary" size="md" onclick={recheck} disabled={checking}>
    <RefreshCw size={16} aria-hidden="true" />
    {t('p2p.recheck')}
  </Button>
</section>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-4);
    border-radius: var(--radius-lg);
  }
  .icon {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-accent-2);
    background: rgba(0, 229, 168, 0.12);
    box-shadow: var(--lift), var(--shadow-1);
  }
  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-lg);
  }
  .lead {
    margin: 0;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
  }
  ol {
    margin: 0;
    padding-left: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    font-size: var(--text-sm);
  }
</style>
