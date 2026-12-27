<script lang="ts">
  import { onMount } from 'svelte';
  import { canScanQr } from '@halo/services';
  import { Button, Icon, IconButton } from '@halo/ui';
  import Wifi from '@lucide/svelte/icons/wifi';
  import WifiOff from '@lucide/svelte/icons/wifi-off';
  import Radio from '@lucide/svelte/icons/radio';
  import type { AppServices } from '../boot/create-services';
  import { nav } from '../state/nav.svelte';
  import { appP2P } from '../state/p2p.svelte';
  import AddressJoin from './AddressJoin.svelte';
  import BringFriends from './BringFriends.svelte';
  import Lobby from './Lobby.svelte';
  import RoomList from './RoomList.svelte';
  import ScanJoin from './ScanJoin.svelte';
  import { isIos } from '../state/edge-back';
  import { t } from '../i18n';

  let { services }: { services: AppServices } = $props();
  const online = $derived(appP2P.network?.kind === 'lan');
  const busy = $derived(appP2P.status !== 'idle');
  // iOS blocks the multicast that room discovery uses (it needs an Apple-granted entitlement): join by QR there.
  const discovery = !isIos(navigator.userAgent, navigator.maxTouchPoints);

  onMount(() => {
    void appP2P.checkNetwork().then(async () => {
      if (discovery) await appP2P.watch();
    });
    return () => appP2P.unwatch();
  });
</script>

<div class="screen">
  <header class="header">
    <IconButton label="Back" onclick={() => nav.back()}><Icon name="arrow-left" /></IconButton>
    <h1>{t('p2p.title')}</h1>
    <span class="spacer"></span>
  </header>

  {#if appP2P.session}
    <Lobby {services} />
  {:else}
    <div class="status" class:ok={online}>
      {#if online}<Wifi size={18} aria-hidden="true" />{:else}<WifiOff
          size={18}
          aria-hidden="true"
        />{/if}
      <span>{online ? t('p2p.networkOk') : t('p2p.networkNone')}</span>
      {#if online}<span class="ip">{appP2P.network?.addrs[0]?.ip}</span>{/if}
    </div>

    {#if online}
      <Button variant="primary" size="lg" disabled={busy} onclick={() => void appP2P.host()}>
        <Radio size={18} aria-hidden="true" />
        {appP2P.status === 'hosting' ? t('p2p.hosting') : t('p2p.host')}
      </Button>
      {#if canScanQr()}<ScanJoin {busy} />{/if}
      {#if discovery}
        <RoomList rooms={appP2P.rooms} {busy} onjoin={(room) => void appP2P.join(room)} />
      {/if}
      <AddressJoin {busy} onjoin={(host, port) => void appP2P.joinAddress(host, port)} />
    {:else}
      <BringFriends {services} />
    {/if}

    {#if appP2P.error}<p class="error">{appP2P.error}</p>{/if}
  {/if}
</div>

<style>
  .screen {
    height: 100%;
    overflow-y: auto;
    box-sizing: border-box;
    padding: calc(var(--safe-top) + var(--space-4)) var(--gutter)
      calc(var(--safe-bottom) + var(--space-4));
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--text-xl);
  }
  .spacer {
    width: 44px;
  }
  .status {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3);
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-warning);
    background: rgba(255, 200, 87, 0.08);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .status.ok {
    color: var(--color-success);
    background: rgba(46, 229, 157, 0.08);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .ip {
    margin-left: auto;
    font-size: 11px;
    color: var(--color-text-muted);
  }
  .error {
    margin: 0;
    color: var(--color-danger);
    font-size: var(--text-sm);
  }
</style>
