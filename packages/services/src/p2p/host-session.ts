import type { P2PMessage, P2PSession, PeerInfo, RoomInfo, Unsubscribe } from '@halo/game-sdk';
import { SessionEvents } from './emitter';
import type { Link } from './link';
import {
  cleanName,
  decode,
  encode,
  PROTOCOL_VERSION,
  RESERVED_PREFIX,
  type Frame,
} from './protocol';

export interface SelfInfo {
  name: string;
  avatar: string;
}

export interface HostTiming {
  handshakeMs: number;
  pingEveryMs: number;
  deadAfterMs: number;
}

export const DEFAULT_TIMING: HostTiming = {
  handshakeMs: 5000,
  pingEveryMs: 4000,
  deadAfterMs: 14000,
};

interface Guest {
  link: Link;
  info: PeerInfo;
  lastSeen: number;
  pingSentAt: Map<number, number>;
}

/** The authoritative end of a room: admits guests, relays messages and tracks who is alive. */
export class HostSession implements P2PSession {
  readonly role = 'host';
  readonly selfId = 'host';
  private readonly events = new SessionEvents();
  private readonly guests = new Map<string, Guest>();
  private readonly timer: ReturnType<typeof setInterval>;
  private nextGuest = 0;
  private pingN = 0;

  constructor(
    readonly room: RoomInfo,
    private readonly self: SelfInfo,
    private readonly onShutdown: () => void,
    private readonly timing: HostTiming = DEFAULT_TIMING,
  ) {
    this.timer = setInterval(() => this.heartbeat(), timing.pingEveryMs);
  }

  peers(): PeerInfo[] {
    const me: PeerInfo = { id: 'host', ...this.self, isHost: true, rttMs: 0 };
    return [me, ...[...this.guests.values()].map((g) => g.info)];
  }

  on(type: string, handler: (m: P2PMessage) => void): Unsubscribe {
    return this.events.on(type, handler);
  }
  onPeers(handler: (p: PeerInfo[]) => void): Unsubscribe {
    return this.events.onPeers(handler);
  }
  onClose(handler: (reason: string) => void): Unsubscribe {
    return this.events.onClose(handler);
  }

  send(type: string, payload: unknown, to?: string): void {
    if (type.startsWith(RESERVED_PREFIX))
      throw new Error(`"${RESERVED_PREFIX}" types are reserved`);
    const frame: Frame = { t: 'app', type, payload, from: 'host', ...(to ? { to } : {}) };
    for (const [id, g] of this.guests) if (!to || to === id) g.link.send(encode(frame));
  }

  /** Take over a freshly accepted connection. It must say hello before anything else. */
  accept(link: Link): void {
    let admitted: Guest | null = null;
    const giveUp = setTimeout(() => link.close(), this.timing.handshakeMs);
    link.onMessage((raw) => {
      const frame = decode(raw);
      if (!frame) return;
      if (admitted) return this.fromGuest(admitted, frame);
      clearTimeout(giveUp);
      admitted = this.admit(link, frame);
    });
    link.onClose(() => {
      clearTimeout(giveUp);
      if (admitted) this.drop(admitted.info.id);
    });
  }

  private admit(link: Link, frame: Frame): Guest | null {
    const refuse = (reason: 'full' | 'version' | 'invalid'): null => {
      link.send(encode({ t: 'reject', reason }));
      link.close();
      return null;
    };
    if (frame.t !== 'hello') return refuse('invalid');
    if (frame.v !== PROTOCOL_VERSION) return refuse('version');
    if (this.guests.size + 1 >= this.room.maxPlayers) return refuse('full');
    const id = `g${(this.nextGuest += 1)}`;
    const info: PeerInfo = {
      id,
      name: cleanName(frame.name),
      avatar: frame.avatar,
      isHost: false,
      rttMs: null,
    };
    const guest: Guest = { link, info, lastSeen: Date.now(), pingSentAt: new Map() };
    this.guests.set(id, guest);
    link.send(encode({ t: 'welcome', selfId: id, room: this.room, peers: this.peers() }));
    this.announcePeers();
    return guest;
  }

  private fromGuest(guest: Guest, frame: Frame): void {
    guest.lastSeen = Date.now();
    if (frame.t === 'pong') return this.recordPong(guest, frame.n);
    if (frame.t === 'app' && !frame.type.startsWith(RESERVED_PREFIX)) this.route(guest, frame);
  }

  /** Deliver to the host if addressed to it, and forward to the guests it is addressed to. */
  private route(guest: Guest, frame: Extract<Frame, { t: 'app' }>): void {
    const { type, payload, to } = frame;
    const from = guest.info.id;
    if (!to || to === 'host') this.events.message({ type, payload, from });
    const relay = encode({ t: 'app', type, payload, from, ...(to ? { to } : {}) });
    for (const [id, g] of this.guests) if (id !== from && (!to || to === id)) g.link.send(relay);
  }

  private recordPong(guest: Guest, n: number): void {
    const sent = guest.pingSentAt.get(n);
    if (sent === undefined) return;
    guest.pingSentAt.delete(n);
    guest.info = { ...guest.info, rttMs: Date.now() - sent };
    this.announcePeers();
  }

  private heartbeat(): void {
    const now = Date.now();
    for (const [id, g] of this.guests) {
      if (now - g.lastSeen > this.timing.deadAfterMs) {
        g.link.close();
        this.drop(id);
        continue;
      }
      const n = (this.pingN += 1);
      g.pingSentAt.set(n, now);
      g.link.send(encode({ t: 'ping', n }));
    }
  }

  private drop(id: string): void {
    if (this.guests.delete(id)) this.announcePeers();
  }

  private announcePeers(): void {
    const list = this.peers();
    const frame = encode({ t: 'peers', peers: list });
    this.guests.forEach((g) => g.link.send(frame));
    this.events.peers(list);
  }

  leave(): void {
    if (!this.events.close('left')) return;
    clearInterval(this.timer);
    this.guests.forEach((g) => g.link.close());
    this.guests.clear();
    this.onShutdown();
  }
}
