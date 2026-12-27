import type { P2PMessage, P2PSession, PeerInfo, RoomInfo, Unsubscribe } from '@halo/game-sdk';
import { SessionEvents } from './emitter';
import type { SelfInfo } from './host-session';
import type { Link } from './link';
import { decode, encode, PROTOCOL_VERSION, RESERVED_PREFIX, type Frame } from './protocol';

const HANDSHAKE_MS = 5000;

export class JoinError extends Error {
  constructor(readonly reason: 'full' | 'version' | 'invalid' | 'timeout' | 'closed') {
    super(`could not join room: ${reason}`);
    this.name = 'JoinError';
  }
}

/** A guest's view of a room: everything goes through the host. */
export class GuestSession implements P2PSession {
  readonly role = 'guest';
  private readonly events = new SessionEvents();

  private constructor(
    private readonly link: Link,
    readonly selfId: string,
    readonly room: RoomInfo,
    private list: PeerInfo[],
  ) {
    link.onMessage((raw) => this.handle(decode(raw)));
    link.onClose(() => this.events.close('host-left'));
  }

  /** Say hello and wait for the host's verdict. */
  static join(link: Link, self: SelfInfo, timeoutMs = HANDSHAKE_MS): Promise<GuestSession> {
    return new Promise((resolve, reject) => {
      const fail = (error: JoinError): void => {
        clearTimeout(timer);
        link.close();
        reject(error);
      };
      const timer = setTimeout(() => fail(new JoinError('timeout')), timeoutMs);
      link.onClose(() => fail(new JoinError('closed')));
      link.onMessage((raw) => {
        const frame = decode(raw);
        if (frame?.t === 'reject') return fail(new JoinError(frame.reason));
        if (frame?.t !== 'welcome') return;
        clearTimeout(timer);
        resolve(new GuestSession(link, frame.selfId, frame.room, frame.peers));
      });
      link.send(encode({ t: 'hello', v: PROTOCOL_VERSION, name: self.name, avatar: self.avatar }));
    });
  }

  peers(): PeerInfo[] {
    return this.list;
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
    if (this.events.closed) return;
    this.link.send(encode({ t: 'app', type, payload, from: this.selfId, ...(to ? { to } : {}) }));
  }

  private handle(frame: Frame | null): void {
    if (!frame) return;
    if (frame.t === 'ping') this.link.send(encode({ t: 'pong', n: frame.n }));
    else if (frame.t === 'peers') {
      this.list = frame.peers;
      this.events.peers(frame.peers);
    } else if (frame.t === 'app') {
      this.events.message({ type: frame.type, payload: frame.payload, from: frame.from });
    }
  }

  leave(): void {
    if (!this.events.close('left')) return;
    this.link.close();
  }
}
