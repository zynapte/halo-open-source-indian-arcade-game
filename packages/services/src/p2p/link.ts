import type { NetworkInfo, RoomInfo, Unsubscribe } from '@halo/game-sdk';

/** One open connection to another device. Messages are opaque strings; the protocol parses them. */
export interface Link {
  send(data: string): void;
  close(): void;
  /** Messages that arrive before a handler is set must be kept and delivered once it is. */
  onMessage(handler: (data: string) => void): void;
  onClose(handler: () => void): void;
}

export interface Listener {
  port: number;
  addrs: { iface: string; ip: string }[];
  stop(): void;
}

/** What a host announces so nearby devices can list its room. */
export interface Advertisement {
  code: string;
  name: string;
  gameId: string | null;
  maxPlayers: number;
}

/**
 * The only platform-specific piece. The Tauri build backs it with mDNS and TCP; tests and the
 * browser dev build use an in-memory version. Everything above this is plain TypeScript.
 */
export interface RawTransport {
  network(): Promise<NetworkInfo>;
  listen(ad: Advertisement, onAccept: (link: Link) => void): Promise<Listener>;
  connect(host: string, port: number): Promise<Link>;
  discover(onChange: (rooms: RoomInfo[]) => void): Unsubscribe;
}
