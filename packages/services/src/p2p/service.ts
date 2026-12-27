import type { P2PService, RoomInfo } from '@halo/game-sdk';
import { GuestSession } from './guest-session';
import { HostSession, type SelfInfo } from './host-session';
import type { Link, RawTransport } from './link';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 4;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;

/** Four characters with no look-alikes (no 0/O, 1/I). */
export function newRoomCode(random: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)] ?? 'A';
  }
  return code;
}

async function connectAny(transport: RawTransport, addrs: string[], port: number): Promise<Link> {
  let last: unknown = new Error('no address to try');
  for (const addr of addrs) {
    try {
      return await transport.connect(addr, port);
    } catch (error) {
      last = error;
    }
  }
  throw last;
}

async function hostRoom(
  transport: RawTransport,
  me: SelfInfo,
  opts: { gameId: string | null; maxPlayers: number },
): Promise<HostSession> {
  const code = newRoomCode();
  const size = Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, opts.maxPlayers));
  const room: RoomInfo = {
    code,
    hostName: me.name,
    gameId: opts.gameId,
    maxPlayers: size,
    addrs: [],
    port: 0,
  };
  let stop = (): void => {};
  const session = new HostSession(room, me, () => stop());
  const ad = { code, name: me.name, gameId: opts.gameId, maxPlayers: size };
  const listener = await transport.listen(ad, (link) => session.accept(link));
  stop = listener.stop;
  room.port = listener.port;
  room.addrs = listener.addrs.map((a) => a.ip);
  return session;
}

/** Wire a platform transport and the player's identity into the service games and screens use. */
export function createP2PService(transport: RawTransport, self: () => SelfInfo): P2PService {
  return {
    network: () => transport.network(),
    host: (opts) => hostRoom(transport, self(), opts),
    discover: (onChange) => transport.discover(onChange),
    join: async (room) =>
      GuestSession.join(await connectAny(transport, room.addrs, room.port), self()),
    joinAddress: async (host, port) =>
      GuestSession.join(await transport.connect(host, port), self()),
  };
}
