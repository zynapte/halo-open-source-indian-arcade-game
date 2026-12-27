import type { NetworkInfo, RoomInfo } from '@halo/game-sdk';
import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import type { Advertisement, Link, Listener, RawTransport } from './link';

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

interface Entry {
  backlog: string[];
  onMessage: ((data: string) => void) | null;
  onClose: (() => void) | null;
  closed: boolean;
}

interface FoundEvent {
  id: string;
  code: string;
  name: string;
  gameId: string;
  maxPlayers: number;
  addrs: string[];
  port: number;
}

/**
 * Events can reach us before the command that created a connection returns, so every connection
 * id gets an entry on first sight and a link claims it later, draining anything that queued up.
 */
class Connections {
  private readonly entries = new Map<number, Entry>();
  private ready: Promise<UnlistenFn[]> | null = null;

  entry(id: number): Entry {
    let e = this.entries.get(id);
    if (!e) {
      e = { backlog: [], onMessage: null, onClose: null, closed: false };
      this.entries.set(id, e);
    }
    return e;
  }

  /** Subscribe to the shared message/closed events once. */
  start(): Promise<UnlistenFn[]> {
    this.ready ??= Promise.all([
      listen<{ connId: number; data: string }>('p2p://message', ({ payload }) => {
        const e = this.entry(payload.connId);
        if (e.onMessage) e.onMessage(payload.data);
        else e.backlog.push(payload.data);
      }),
      listen<{ connId: number }>('p2p://conn-closed', ({ payload }) => {
        const e = this.entry(payload.connId);
        e.closed = true;
        e.onClose?.();
      }),
    ]);
    return this.ready;
  }

  link(id: number): Link {
    const e = this.entry(id);
    return {
      send: (data) => void invoke('p2p_send', { connId: id, data }).catch(() => this.drop(id)),
      close: () => void invoke('p2p_close', { connId: id }).catch(() => {}),
      onMessage: (handler) => {
        e.onMessage = handler;
        e.backlog.splice(0).forEach(handler);
      },
      onClose: (handler) => {
        e.onClose = handler;
        if (e.closed) handler();
      },
    };
  }

  private drop(id: number): void {
    const e = this.entry(id);
    e.closed = true;
    e.onClose?.();
  }
}

function toRoom(found: FoundEvent): RoomInfo | null {
  const addrs = found.addrs.filter((a) => IPV4.test(a));
  if (addrs.length === 0 || !found.code) return null;
  return {
    code: found.code,
    hostName: found.name || 'Player',
    gameId: found.gameId || null,
    maxPlayers: found.maxPlayers,
    addrs,
    port: found.port,
  };
}

function discoverRooms(onChange: (rooms: RoomInfo[]) => void): () => void {
  const rooms = new Map<string, RoomInfo>();
  const publish = (): void => onChange([...rooms.values()]);
  const offs = Promise.all([
    listen<FoundEvent>('p2p://peer-found', ({ payload }) => {
      const room = toRoom(payload);
      if (room) rooms.set(payload.id, room);
      publish();
    }),
    listen<{ id: string }>('p2p://peer-lost', ({ payload }) => {
      rooms.delete(payload.id);
      publish();
    }),
  ]);
  void invoke('p2p_discover_start').catch(() => {});
  return () => {
    void offs.then((list) => list.forEach((off) => off()));
    void invoke('p2p_discover_stop').catch(() => {});
  };
}

async function listenForGuests(
  conns: Connections,
  ad: Advertisement,
  onAccept: (link: Link) => void,
): Promise<Listener> {
  await conns.start();
  const off = await listen<{ connId: number }>('p2p://conn-open', ({ payload }) =>
    onAccept(conns.link(payload.connId)),
  );
  const started = await invoke<{ port: number; addrs: Listener['addrs'] }>('p2p_host_start', {
    advert: { ...ad, gameId: ad.gameId ?? '', port: 0 },
  });
  return {
    ...started,
    stop: () => {
      off();
      void invoke('p2p_host_stop').catch(() => {});
    },
  };
}

/** The real transport: mDNS discovery and framed TCP, implemented in Rust (src-tauri/src/p2p). */
export function createTauriTransport(): RawTransport {
  const conns = new Connections();
  return {
    async network(): Promise<NetworkInfo> {
      const addrs = await invoke<{ iface: string; ip: string }[]>('p2p_local_addrs');
      return { kind: addrs.length > 0 ? 'lan' : 'none', addrs };
    },
    listen: (ad, onAccept) => listenForGuests(conns, ad, onAccept),
    async connect(host, port) {
      await conns.start();
      return conns.link(await invoke<number>('p2p_connect', { host, port }));
    },
    discover: discoverRooms,
  };
}
