<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Button, toast } from '@halo/ui';
  import ScanLine from '@lucide/svelte/icons/scan-line';
  import { cancelScan, parseInviteLink, scanQr } from '@halo/services';
  import { appP2P } from '../state/p2p.svelte';
  import { t } from '../i18n';

  let { busy }: { busy: boolean } = $props();
  let scanning = $state(false);

  /** The camera sits behind the web view: hide everything but the scanner while it runs. */
  function setScanning(on: boolean): void {
    scanning = on;
    document.documentElement.classList.toggle('qr-scanning', on);
  }

  async function scan(): Promise<void> {
    setScanning(true);
    const result = await scanQr().catch(() => 'cancelled' as const);
    setScanning(false);
    if (result === 'cancelled') return;
    if (result === 'denied') return void toast.show(t('p2p.scanDenied'));
    const room = parseInviteLink(result.text);
    if (room) await appP2P.join(room);
    else toast.show(t('p2p.scanBad'));
  }

  onDestroy(() => {
    if (!scanning) return;
    setScanning(false);
    void cancelScan();
  });
</script>

<Button variant="secondary" size="lg" disabled={busy || scanning} onclick={() => void scan()}>
  <ScanLine size={18} aria-hidden="true" />
  {t('p2p.scanButton')}
</Button>

{#if scanning}
  <div class="qr-scanner">
    <p>{t('p2p.scanHint')}</p>
    <div class="frame"></div>
    <Button variant="primary" size="lg" onclick={() => void cancelScan()}>
      {t('common.cancel')}
    </Button>
  </div>
{/if}

<style>
  .qr-scanner {
    position: fixed;
    inset: 0;
    z-index: 300;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: calc(var(--safe-top) + var(--space-5)) var(--space-4)
      calc(var(--safe-bottom) + var(--space-5));
    color: #fff;
    text-shadow: 0 1px 4px #000;
  }
  p {
    margin: 0;
    font-weight: 700;
    text-align: center;
  }
  .frame {
    width: min(70vw, 280px);
    aspect-ratio: 1;
    border: 3px solid #fff;
    border-radius: var(--radius-lg);
  }
</style>
