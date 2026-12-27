<script lang="ts">
  import { Button } from '@halo/ui';
  import Radio from '@lucide/svelte/icons/radio';
  import type { RoomInfo } from '@halo/game-sdk';
  import { t } from '../i18n';

  interface Props {
    rooms: RoomInfo[];
    busy: boolean;
    onjoin: (room: RoomInfo) => void;
  }

  let { rooms, busy, onjoin }: Props = $props();
</script>

<section class="list">
  <h2>{t('p2p.nearby')}</h2>
  {#if rooms.length === 0}
    <p class="empty"><Radio size={16} class="pulse" aria-hidden="true" /> {t('p2p.searching')}</p>
  {/if}
  {#each rooms as room (room.code + room.port)}
    <div class="row hs-glass">
      <div class="who">
        <strong>{room.hostName}</strong>
        <span class="meta">{t('p2p.roomCode')} {room.code}</span>
      </div>
      <Button variant="primary" size="md" disabled={busy} onclick={() => onjoin(room)}>
        {t('p2p.join')}
      </Button>
    </div>
  {/each}
</section>

<style>
  .list {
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
  .empty {
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
  .empty :global(.pulse) {
    animation: hs-pulse 1.4s ease-in-out infinite;
    animation-play-state: var(--ambient);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3);
    border-radius: var(--radius-md);
  }
  .who {
    display: flex;
    flex-direction: column;
  }
  .meta {
    font-size: 11px;
    color: var(--color-text-muted);
    letter-spacing: 0.5px;
  }
</style>
