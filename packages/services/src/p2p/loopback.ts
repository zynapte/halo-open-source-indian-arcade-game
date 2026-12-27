import type { NetworkInfo, RoomInfo, Unsubscribe } from '@halo/game-sdk';
import type { Advertisement, Link, Listener, RawTransport } from './link';

class Pipe implements Link {
  peer: Pipe | null = null;
  private handler: ((data: string) => void) | null = null;
  private closeHandler: (() => void) | null = null;
  private backlog: string[] = [];
  private open = true;

  send(data: string): void {
    const target = this.peer;
    if (!this.open || !target) return;
    queueMicrotask(() => target.receive(data));
  }

  private receive(data: string): void {
    if (this.handler) this.handler(data);
    else this.backlog.push(data);
  }

  onMessage(handler: (data: string) => void): void {
    this.handler = handler;
    this.backlog.splice(0).forEach(handler);
  }

  onClose(handler: () => void): void {
    this.closeHandler = handler;
  }

  close(): void {
    if (!this.open) return;
    this.open = false;
    const other = this.peer;
    queueMicrotask(() => {
      this.closeHandler?.();
      other?.close();
    });
  }
}

interface Hosted {
  ad: Advertisement;
  port: number;
  accept: (link: Link) => void;
}

/** In-memory "network" shared by every device created from it. Used by tests and the browser dev build. */
export class LoopbackHub {
  private readonly hosts = new Map<number, Hosted>();
  private readonly watchers = new Set<(rooms: RoomInfo[]) => void>();
  private nextPort = 40000;

  device(ip: string, kind: NetworkInfo['kind'] = 'lan'): RawTransport {
    return {
      network: async () => ({ kind, addrs: kind === 'lan' ? [{ iface: 'lo0', ip }] : [] }),
      listen: async (ad, accept) => this.listen(ip, ad, accept),
      connect: async (_host, port) => this.connect(port),
      discover: (onChange) => this.watch(onChange),
    };
  }

  private listen(ip: string, ad: Advertisement, accept: (link: Link) => void): Listener {
    const port = (this.nextPort += 1);
    this.hosts.set(port, { ad, port, accept });
    this.publish();
    return {
      port,
      addrs: [{ iface: 'lo0', ip }],
      stop: () => {
        this.hosts.delete(port);
        this.publish();
      },
    };
  }

  private connect(port: number): Link {
    const host = this.hosts.get(port);
    if (!host) throw new Error('connection refused');
    const client = new Pipe();
    const server = new Pipe();
    client.peer = server;
    server.peer = client;
    host.accept(server);
    return client;
  }

  private watch(onChange: (rooms: RoomInfo[]) => void): Unsubscribe {
    this.watchers.add(onChange);
    onChange(this.rooms());
    return () => this.watchers.delete(onChange);
  }

  private rooms(): RoomInfo[] {
    return [...this.hosts.values()].map(({ ad, port }) => ({
      code: ad.code,
      hostName: ad.name,
      gameId: ad.gameId,
      maxPlayers: ad.maxPlayers,
      addrs: ['127.0.0.1'],
      port,
    }));
  }

  private publish(): void {
    const rooms = this.rooms();
    this.watchers.forEach((w) => w(rooms));
  }
}
