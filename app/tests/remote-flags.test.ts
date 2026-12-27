import { describe, expect, it } from 'vitest';
import { parseFlags } from '../src/cloud/flags.svelte';
import { orderGames } from '../src/launcher/order';
import type { RegistryEntry } from '../src/registry';

const ON = { login: true, leaderboard: true, gamesOrder: null };

describe('parseFlags', () => {
  it('is on unless a switch is exactly false', () => {
    expect(parseFlags('{"login_enabled":false,"leaderboard_enabled":true}')).toEqual({
      ...ON,
      login: false,
    });
    expect(parseFlags('{"leaderboard_enabled":false}')).toEqual({ ...ON, leaderboard: false });
  });

  it('treats missing, empty or broken answers as on', () => {
    for (const bad of [null, undefined, '', 'nope', '{}', '[]'])
      expect(parseFlags(bad)).toEqual(ON);
  });

  it('reads the remote game order only when switched on, keeping clean ids', () => {
    const on = '{"games_order_enabled":true,"games_order":"snake, tetris,,bad id!,memory"}';
    expect(parseFlags(on).gamesOrder).toEqual(['snake', 'tetris', 'memory']);
    expect(parseFlags('{"games_order_enabled":false,"games_order":"snake"}').gamesOrder).toBeNull();
    expect(parseFlags('{"games_order_enabled":true,"games_order":""}').gamesOrder).toBeNull();
    expect(parseFlags('{"games_order_enabled":true}').gamesOrder).toBeNull();
  });
});

const game = (id: string, status: 'live' | 'coming-soon' = 'live'): RegistryEntry =>
  ({ manifest: { id, status } }) as unknown as RegistryEntry;

describe('orderGames', () => {
  const games = [game('a'), game('b'), game('c'), game('d'), game('soon', 'coming-soon')];
  const ids = (list: RegistryEntry[]): string[] => list.map((g) => g.manifest.id);
  const none = (): number => 0;

  it('puts games not out yet last and keeps a steady order for unknown games', () => {
    expect(ids(orderGames(games, { remote: null, plays: none }))).toEqual([
      'a',
      'b',
      'c',
      'd',
      'soon',
    ]);
  });

  it('puts the built-in popular games first for a new player', () => {
    const real = [
      game('quick-min'),
      game('prime-ninja'),
      game('tetris'),
      game('carrom'),
      game('2048'),
    ];
    expect(ids(orderGames(real, { remote: null, plays: none })).slice(0, 3)).toEqual([
      'carrom',
      'tetris',
      '2048',
    ]);
  });

  it('lifts the games this player plays most above the popular list', () => {
    const real = [game('quick-min'), game('tetris'), game('carrom')];
    const plays = (id: string): number => (id === 'quick-min' ? 30 : 0);
    expect(ids(orderGames(real, { remote: null, plays }))).toEqual([
      'quick-min',
      'carrom',
      'tetris',
    ]);
  });

  it('the remote list beats everything, in its own order; unknown ids are ignored', () => {
    const plays = (id: string): number => (id === 'd' ? 99 : 0);
    expect(ids(orderGames(games, { remote: ['c', 'nope', 'a'], plays }))).toEqual([
      'c',
      'a',
      'd',
      'b',
      'soon',
    ]);
    expect(ids(orderGames(games, { remote: ['soon', 'b'], plays: none }))).toEqual([
      'b',
      'a',
      'c',
      'd',
      'soon',
    ]);
  });
});
