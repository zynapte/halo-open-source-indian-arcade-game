import { describe, expect, it, vi } from 'vitest';
import type { P2PService, P2PSession } from '@halo/game-sdk';
import { JoinError } from '../src/p2p/guest-session';
import { buildInviteLink, inviteMessage, parseInviteLink } from '../src/p2p/invite';
import { LoopbackHub } from '../src/p2p/loopback';
import { decode, encode } from '../src/p2p/protocol';
import { createP2PService, newRoomCode } from '../src/p2p/service';

const flush = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

function lobby(): { hub: LoopbackHub; device: (name: string, ip: string) => P2PService } {
  const hub = new LoopbackHub();
  return {
    hub,
    device: (name, ip) => createP2PService(hub.device(ip), () => ({ name, avatar: 'av-01' })),
  };
}

async function room(maxPlayers = 4): Promise<{
  host: P2PSession;
  join: (name: string) => Promise<P2PSession>;
}> {
  const { device } = lobby();
  const host = await device('Hosty', '192.168.0.2').host({ gameId: null, maxPlayers });
  return { host, join: (name) => device(name, '192.168.0.9').join(host.room) };
}

describe('protocol', () => {
  it('round-trips frames and rejects garbage', () => {
    const frame = { t: 'ping', n: 3 } as const;
    expect(decode(encode(frame))).toEqual(frame);
    expect(decode('not json')).toBeNull();
    expect(decode('{"t":"app"}')).toBeNull();
    expect(decode('{"t":"nope"}')).toBeNull();
    expect(decode('{"t":"pong","n":"x"}')).toBeNull();
  });

  it('makes room codes from an unambiguous alphabet', () => {
    for (let i = 0; i < 50; i += 1) expect(newRoomCode()).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
  });
});

describe('rooms', () => {
  it('lets guests join and keeps everyone in sync', async () => {
    const { host, join } = await room();
    const a = await join('Ann');
    const b = await join('Bo');
    await flush();
    expect(host.peers().map((p) => p.name)).toEqual(['Hosty', 'Ann', 'Bo']);
    expect(a.peers()).toHaveLength(3);
    expect(a.selfId).not.toBe(b.selfId);
    expect(a.role).toBe('guest');
    expect(host.role).toBe('host');
  });

  it('broadcasts, targets and relays messages', async () => {
    const { host, join } = await room();
    const a = await join('Ann');
    const b = await join('Bo');
    const got: string[] = [];
    host.on('move', (m) => got.push(`host<-${m.from}:${String(m.payload)}`));
    a.on('move', (m) => got.push(`a<-${m.from}:${String(m.payload)}`));
    b.on('move', (m) => got.push(`b<-${m.from}:${String(m.payload)}`));
    a.send('move', 'x');
    await flush();
    expect(got.sort()).toEqual([`b<-${a.selfId}:x`, `host<-${a.selfId}:x`]);
    got.length = 0;
    b.send('move', 'y', a.selfId);
    host.send('move', 'z', b.selfId);
    await flush();
    expect(got.sort()).toEqual([`a<-${b.selfId}:y`, 'b<-host:z']);
  });

  it('refuses guests when full and reserves halo.* types', async () => {
    const { host, join } = await room(2);
    await join('Ann');
    await expect(join('Late')).rejects.toBeInstanceOf(JoinError);
    expect(() => host.send('halo.hack', 1)).toThrow();
  });

  it('closes guests when the host leaves, and drops guests that leave', async () => {
    const { host, join } = await room();
    const a = await join('Ann');
    const b = await join('Bo');
    const closed = vi.fn();
    a.onClose(closed);
    b.leave();
    await flush();
    expect(host.peers().map((p) => p.name)).toEqual(['Hosty', 'Ann']);
    host.leave();
    await flush();
    expect(closed).toHaveBeenCalledWith('host-left');
  });

  it('measures round-trip time with heartbeats', async () => {
    vi.useFakeTimers();
    try {
      const { host, join } = await room();
      const a = await join('Ann');
      await vi.advanceTimersByTimeAsync(4500);
      expect(host.peers().find((p) => p.id === a.selfId)?.rttMs).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('discovery and invites', () => {
  it('lists hosted rooms and forgets stopped ones', async () => {
    const { device } = lobby();
    const seen: string[][] = [];
    const stop = device('Guest', '192.168.0.9').discover((r) => seen.push(r.map((x) => x.code)));
    const host = await device('Hosty', '192.168.0.2').host({ gameId: 'tetris', maxPlayers: 2 });
    expect(seen.at(-1)).toEqual([host.room.code]);
    host.leave();
    expect(seen.at(-1)).toEqual([]);
    stop();
  });

  it('builds and parses invite links, rejecting tampered ones', async () => {
    const { host } = await room();
    const link = buildInviteLink(host.room);
    expect(parseInviteLink(link)).toMatchObject({ code: host.room.code, port: host.room.port });
    expect(parseInviteLink('halo://join?code=ZZZZ&h=evil.com&p=1')).toBeNull();
    expect(parseInviteLink('https://x.test')).toBeNull();
    expect(inviteMessage(host.room).text).toContain(host.room.code);
  });

  it('reports no network when the device has no address', async () => {
    const hub = new LoopbackHub();
    const svc = createP2PService(hub.device('', 'none'), () => ({ name: 'x', avatar: 'av-01' }));
    expect((await svc.network()).kind).toBe('none');
  });
});
