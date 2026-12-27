<script lang="ts">
  import { Button, toast } from '@halo/ui';
  import QRCode from 'qrcode';
  import Share2 from '@lucide/svelte/icons/share-2';
  import Send from '@lucide/svelte/icons/send';
  import Signal from '@lucide/svelte/icons/signal';
  import { buildInviteLink, inviteMessage } from '@halo/services';
  import type { AppServices } from '../boot/create-services';
  import { appP2P } from '../state/p2p.svelte';
  import { shareInvite } from './invite';
  import { t } from '../i18n';

  let { services }: { services: AppServices } = $props();
  const session = $derived(appP2P.session);
  let qr = $state('');

  $effect(() => {
    if (session?.role !== 'host') return;
    void QRCode.toDataURL(buildInviteLink(session.room), { margin: 1, width: 200 }).then(
      (url) => (qr = url),
    );
  });

  $effect(() => {
    if (!session) return;
    return session.on('test.ping', (m) => {
      const from = appP2P.peers.find((p) => p.id === m.from)?.name ?? m.from;
      toast.show(t('p2p.pingFrom', { name: from }));
    });
  });
</script>

{#if session}
  <section class="lobby hs-glass">
    <span class="label">{t('p2p.roomCode')}</span>
    <div class="code">{session.room.code}</div>
    {#if session.role === 'host' && session.room.addrs[0]}
      <span class="hint"
        >{t('p2p.address', { address: `${session.room.addrs[0]}:${session.room.port}` })}</span
      >
    {/if}
    {#if qr}
      <img class="qr" src={qr} alt={t('p2p.scan')} width="160" height="160" />
      <span class="hint">{t('p2p.scan')}</span>
    {/if}
    {#if session.role === 'host'}
      <Button
        variant="primary"
        size="md"
        onclick={() => void shareInvite(services, inviteMessage(session.room))}
      >
        <Share2 size={16} aria-hidden="true" />
        {t('p2p.invite')}
      </Button>
    {/if}
  </section>

  <section class="players">
    <h2>{t('p2p.players')} ({appP2P.peers.length}/{session.room.maxPlayers})</h2>
    {#each appP2P.peers as peer (peer.id)}
      <div class="peer">
        <span class="name">{peer.name}</span>
        {#if peer.isHost}<span class="tag">{t('p2p.host.tag')}</span>{/if}
        {#if peer.rttMs !== null && !peer.isHost}
          <span class="rtt"><Signal size={12} aria-hidden="true" /> {peer.rttMs} ms</span>
        {/if}
      </div>
    {/each}
  </section>

  <Button variant="secondary" size="md" onclick={() => session.send('test.ping', Date.now())}>
    <Send size={16} aria-hidden="true" />
    {t('p2p.testPing')}
  </Button>
  <p class="soon">{t('p2p.startSoon')}</p>
  <Button variant="danger" size="md" onclick={() => appP2P.leave()}>{t('p2p.leave')}</Button>
{/if}

<style>
  .lobby {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-4);
    border-radius: var(--radius-lg);
  }
  .label,
  h2 {
    margin: 0;
    font-size: var(--text-xs);
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .code {
    font-family: var(--font-display);
    font-size: var(--text-2xl);
    font-weight: 800;
    letter-spacing: 8px;
    padding-left: 8px;
  }
  .qr {
    background: #fff;
    border-radius: var(--radius-sm);
    padding: var(--space-2);
  }
  .hint {
    font-size: 11px;
    color: var(--color-text-muted);
  }
  .players {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .peer {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3);
    border-radius: var(--radius-md);
    background: var(--fill-1);
  }
  .name {
    flex: 1;
    font-weight: 700;
  }
  .tag {
    font-size: 10px;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: var(--radius-full);
    color: var(--color-warning);
    box-shadow: var(--lift), var(--shadow-1);
  }
  .rtt {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: var(--color-accent-2);
  }
  .soon {
    margin: 0;
    text-align: center;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
