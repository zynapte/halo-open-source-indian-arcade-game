import type { InviteText, RoomInfo } from '@halo/game-sdk';

const SCHEME = 'halo://join';
const MAX_ADDRS = 4;
const PORT_MAX = 65535;

/** Where friends without the app can get it. Replace with the real store URL when it exists. */
export const STORE_URL = 'https://play.google.com/store/apps/details?id=com.zynapte.halo';

/** A link that carries everything needed to join without discovery: code, addresses and port. */
export function buildInviteLink(room: RoomInfo): string {
  const q = new URLSearchParams({
    code: room.code,
    h: room.addrs.slice(0, MAX_ADDRS).join(','),
    p: String(room.port),
    n: room.hostName,
    m: String(room.maxPlayers),
  });
  if (room.gameId) q.set('g', room.gameId);
  return `${SCHEME}?${q.toString()}`;
}

const validPort = (p: number): boolean => Number.isInteger(p) && p >= 1 && p <= PORT_MAX;
const validAddrs = (list: string[]): string[] => list.filter((a) => /^[\d.]{7,15}$/.test(a));

/** Read an invite link back into a room; null when it is not a valid Nukkad Arcade invite. */
export function parseInviteLink(link: string): RoomInfo | null {
  if (!link.startsWith(`${SCHEME}?`)) return null;
  const q = new URLSearchParams(link.slice(SCHEME.length + 1));
  const addrs = validAddrs((q.get('h') ?? '').split(','));
  const port = Number(q.get('p'));
  const code = q.get('code') ?? '';
  if (!/^[A-Z0-9]{4}$/.test(code) || addrs.length === 0 || !validPort(port)) return null;
  return {
    code,
    addrs,
    port,
    hostName: q.get('n') ?? 'Friend',
    gameId: q.get('g'),
    maxPlayers: Number(q.get('m')) || 2,
  };
}

/** Message friends receive: how to get the app and how to land on the same network. */
export function inviteMessage(room: RoomInfo): InviteText {
  const game = room.gameId ? ` for ${room.gameId}` : '';
  return {
    title: 'Play Nukkad Arcade with me',
    text: [
      `${room.hostName} invited you to a Nukkad Arcade room${game}.`,
      `1. Get the app: ${STORE_URL}`,
      `2. Join the same Wi-Fi as ${room.hostName}, or connect to their phone hotspot.`,
      `3. Open Nukkad Arcade, tap Play with friends, then scan the host's QR code or join by address ${room.addrs[0] ?? ''}:${room.port}.`,
      buildInviteLink(room),
    ].join('\n'),
  };
}

/** Invite with no room attached: used to bring friends onto one network before anyone hosts. */
export function generalInvite(nickname: string): InviteText {
  return {
    title: 'Play Nukkad Arcade with me',
    text: [
      `${nickname} wants to play Nukkad Arcade with you.`,
      `1. Get the app: ${STORE_URL}`,
      '2. Join the same Wi-Fi, or connect to a phone hotspot.',
      '3. Open Nukkad Arcade and tap Play with friends.',
    ].join('\n'),
  };
}
