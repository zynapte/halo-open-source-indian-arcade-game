import type { PeerInfo, RoomInfo } from '@halo/game-sdk';

export const PROTOCOL_VERSION = 1;
/** Message types the infrastructure keeps for itself. */
export const RESERVED_PREFIX = 'halo.';
export const MAX_NAME_CHARS = 24;

export type RejectReason = 'full' | 'version' | 'invalid';

export type Frame =
  | { t: 'hello'; v: number; name: string; avatar: string }
  | { t: 'welcome'; selfId: string; room: RoomInfo; peers: PeerInfo[] }
  | { t: 'reject'; reason: RejectReason }
  | { t: 'peers'; peers: PeerInfo[] }
  | { t: 'app'; type: string; payload: unknown; from: string; to?: string }
  | { t: 'ping'; n: number }
  | { t: 'pong'; n: number };

export const encode = (frame: Frame): string => JSON.stringify(frame);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function validPeer(p: unknown): p is PeerInfo {
  return (
    isObject(p) && isStr(p.id) && isStr(p.name) && isStr(p.avatar) && typeof p.isHost === 'boolean'
  );
}

function validRoom(r: unknown): r is RoomInfo {
  return (
    isObject(r) &&
    isStr(r.code) &&
    isStr(r.hostName) &&
    isNum(r.maxPlayers) &&
    isNum(r.port) &&
    Array.isArray(r.addrs) &&
    r.addrs.every(isStr)
  );
}

const hasPeers = (d: Record<string, unknown>): boolean => isPeerList(d.peers);

/** One validator per frame type; a frame is accepted only if its type's check passes. */
const CHECKS: Record<Frame['t'], (d: Record<string, unknown>) => boolean> = {
  hello: (d) => isNum(d.v) && isStr(d.name) && isStr(d.avatar),
  welcome: (d) => isStr(d.selfId) && validRoom(d.room) && hasPeers(d),
  reject: (d) => isStr(d.reason),
  peers: hasPeers,
  app: (d) => isStr(d.type) && isStr(d.from),
  ping: (d) => isNum(d.n),
  pong: (d) => isNum(d.n),
};

/** Parse and validate one frame from the wire; null for anything malformed. */
export function decode(raw: string): Frame | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(data) || !isStr(data.t) || !Object.hasOwn(CHECKS, data.t)) return null;
  const check = CHECKS[data.t as Frame['t']];
  return check(data) ? (data as unknown as Frame) : null;
}

function isPeerList(v: unknown): v is PeerInfo[] {
  return Array.isArray(v) && v.every(validPeer);
}

export const cleanName = (name: string): string => name.trim().slice(0, MAX_NAME_CHARS) || 'Player';
