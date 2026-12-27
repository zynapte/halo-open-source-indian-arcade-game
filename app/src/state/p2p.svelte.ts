import { t } from '../i18n';
import { allowLocalNetwork } from '../nearby/local-network';
import type { AppServices, NetworkInfo, P2PSession, PeerInfo, RoomInfo } from '@halo/game-sdk';

type Status = 'idle' | 'hosting' | 'joining' | 'in-room';

let services: AppServices | null = null;
let network = $state<NetworkInfo | null>(null);
let rooms = $state<RoomInfo[]>([]);
let session = $state.raw<P2PSession | null>(null);
let peers = $state<PeerInfo[]>([]);
let status = $state<Status>('idle');
let error = $state<string | null>(null);
let stopDiscovery: (() => void) | null = null;
let watchRequest = 0;
let detach: (() => void)[] = [];

function attach(next: P2PSession): void {
  session = next;
  peers = next.peers();
  status = 'in-room';
  detach = [next.onPeers((list) => (peers = list)), next.onClose(() => reset())];
}

function reset(): void {
  detach.forEach((off) => off());
  detach = [];
  session = null;
  peers = [];
  status = 'idle';
}

function fail(e: unknown): void {
  error = e instanceof Error ? e.message : 'Something went wrong';
  if (!session) status = 'idle';
}

/** Reactive state for local multiplayer; screens read it, actions go through the service. */
export const appP2P = {
  get network(): NetworkInfo | null {
    return network;
  },
  get rooms(): RoomInfo[] {
    return rooms;
  },
  get session(): P2PSession | null {
    return session;
  },
  get peers(): PeerInfo[] {
    return peers;
  },
  get status(): Status {
    return status;
  },
  get error(): string | null {
    return error;
  },

  init(app: AppServices): void {
    services = app;
  },

  async checkNetwork(): Promise<void> {
    network = (await services?.p2pService.network()) ?? { kind: 'none', addrs: [] };
  },

  /** Start listing nearby rooms. Safe to call repeatedly. */
  async watch(): Promise<void> {
    const asked = ++watchRequest;
    // The player may leave the screen while the system prompt is open.
    if (!(await allowLocalNetwork()) || asked !== watchRequest) return;
    if (stopDiscovery || !services) return;
    stopDiscovery = services.p2pService.discover((list) => {
      const own = session?.room.code;
      rooms = list.filter((r) => r.code !== own);
    });
  },

  unwatch(): void {
    watchRequest += 1;
    stopDiscovery?.();
    stopDiscovery = null;
    rooms = [];
  },

  async host(gameId: string | null = null): Promise<void> {
    if (!services || status !== 'idle') return;
    error = null;
    status = 'hosting';
    try {
      if (!(await allowLocalNetwork())) throw new Error(t('p2p.lanDenied'));
      attach(await services.p2pService.host({ gameId, maxPlayers: 4 }));
    } catch (e) {
      fail(e);
    }
  },

  async join(room: RoomInfo): Promise<void> {
    await this.joinWith(() => services?.p2pService.join(room));
  },

  async joinAddress(host: string, port: number): Promise<void> {
    await this.joinWith(() => services?.p2pService.joinAddress(host, port));
  },

  async joinWith(connect: () => Promise<P2PSession> | undefined): Promise<void> {
    if (status !== 'idle') return;
    error = null;
    status = 'joining';
    try {
      if (!(await allowLocalNetwork())) throw new Error(t('p2p.lanDenied'));
      const joined = await connect();
      if (joined) attach(joined);
      else status = 'idle';
    } catch (e) {
      fail(e);
    }
  },

  leave(): void {
    session?.leave();
    reset();
  },

  clearError(): void {
    error = null;
  },
};
