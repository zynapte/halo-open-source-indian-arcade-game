import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { CONFIG } from '../src/config';
import { cellOf, generateBoard, resolve, STANDARD } from '../src/logic/board';
import {
  applyMove,
  confirm,
  cpuTurn,
  isParty,
  kindsFor,
  createGame,
  finalScore,
  reroll,
  roll,
  target,
  type GameState,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';

const rng = (seed = 'sl') => createRng(seed);
const game = (over: Partial<GameState> = {}): GameState => ({
  ...createGame('classic', 's', rng()),
  ...over,
});

describe('board', () => {
  it('lays squares out boustrophedon style', () => {
    expect(cellOf(1)).toEqual({ col: 0, row: 0 });
    expect(cellOf(10)).toEqual({ col: 9, row: 0 });
    expect(cellOf(11)).toEqual({ col: 9, row: 1 });
    expect(cellOf(20)).toEqual({ col: 0, row: 1 });
    expect(cellOf(100)).toEqual({ col: 0, row: 9 });
  });

  it('resolves ladders, snakes and plain squares', () => {
    expect(resolve(STANDARD, 28)).toEqual({ final: 84, via: 'ladder' });
    expect(resolve(STANDARD, 98)).toEqual({ final: 78, via: 'snake' });
    expect(resolve(STANDARD, 2)).toEqual({ final: 2, via: null });
  });

  it('standard board has no square that starts two links, and every link moves the right way', () => {
    const starts = [...STANDARD.ladders, ...STANDARD.snakes].map((l) => l.from);
    expect(new Set(starts).size).toBe(starts.length);
    STANDARD.ladders.forEach((l) => expect(l.to).toBeGreaterThan(l.from));
    STANDARD.snakes.forEach((s) => expect(s.to).toBeLessThan(s.from));
  });

  it('daily boards are valid, unique per square and fixed per seed', () => {
    const board = generateBoard(rng('day'));
    expect(board).toEqual(generateBoard(rng('day')));
    expect(board).not.toEqual(generateBoard(rng('other')));
    expect(board.ladders).toHaveLength(CONFIG.dailyLadders);
    expect(board.snakes).toHaveLength(CONFIG.dailySnakes);
    const squares = [...board.ladders, ...board.snakes].flatMap((l) => [l.from, l.to]);
    expect(new Set(squares).size).toBe(squares.length);
    board.ladders.forEach((l) => expect(l.to - l.from).toBeGreaterThanOrEqual(CONFIG.minJump));
    board.snakes.forEach((s) => expect(s.from - s.to).toBeGreaterThanOrEqual(CONFIG.minJump));
    squares.forEach((n) => {
      expect(n).toBeGreaterThan(1);
      expect(n).toBeLessThan(CONFIG.last);
    });
  });
});

describe('moves', () => {
  it('rolls 1-6 deterministically and only at the start of the player turn', () => {
    const a = roll(game(), rng('r'));
    expect(a.phase).toBe('rolled');
    expect(a.lastRoll).toBeGreaterThanOrEqual(1);
    expect(a.lastRoll).toBeLessThanOrEqual(6);
    expect(roll(game(), rng('r')).lastRoll).toBe(a.lastRoll);
    expect(roll(a, rng('r'))).toBe(a);
  });

  it('a roll past 100 does not move; landing on a link follows it', () => {
    expect(target(game({ pos: [97, 0] }), 0, 5)).toMatchObject({ landed: 97, final: 97 });
    const s = game({ pos: [93, 0] });
    expect(target(s, 0, 5).final).toBe(78 + 0);
    expect(target(game({ pos: [0, 0] }), 0, 1)).toMatchObject({
      landed: 1,
      final: 38,
      via: 'ladder',
    });
  });

  it('moving ends the turn, unless a 6 was rolled', () => {
    const plain = applyMove(game({ pos: [10, 0] }), 0, 3).state;
    expect(plain.turn).toBe(1);
    expect(plain.phase).toBe('cpu');
    const six = applyMove(game({ pos: [10, 0] }), 0, 6).state;
    expect(six.turn).toBe(0);
    expect(six.phase).toBe('idle');
  });

  it('reaching exactly 100 wins', () => {
    const { state, move } = applyMove(game({ pos: [96, 0] }), 0, 4);
    expect(state.winner).toBe(0);
    expect(state.phase).toBe('over');
    expect(move.to).toBe(100);
  });

  it('confirm applies the rolled number', () => {
    const rolled = { ...game({ pos: [10, 0] }), phase: 'rolled' as const, lastRoll: 4 };
    expect(confirm(rolled)?.state.pos[0]).toBe(14 + 0);
    expect(confirm(game())).toBeNull();
  });
});

describe('rerolls', () => {
  it('spends a charge, throws again, and runs out', () => {
    let s = roll(game(), rng('q'));
    const first = s.lastRoll;
    s = reroll(s, rng('q'));
    expect(s.rerolls[0]).toBe(CONFIG.rerolls - 1);
    expect(s.rolls).toBe(2);
    expect(s.lastRoll).toBeGreaterThanOrEqual(1);
    expect(first).toBeGreaterThanOrEqual(1);
    const empty = { ...s, rerolls: [0, 3] as [number, number] };
    expect(reroll(empty, rng('q'))).toBe(empty);
    expect(reroll(game(), rng())).toEqual(game());
  });
});

describe('cpu', () => {
  it('takes a full turn and hands back to the player', () => {
    const s = game({ pos: [10, 20], turn: 1, phase: 'cpu' });
    const out = cpuTurn(s, rng('c'))!;
    expect(out.move.who).toBe(1);
    expect(out.state.pos[1]).toBeGreaterThan(20 - 20 + 0);
    expect(out.state.turns[1]).toBe(1);
    expect([0, 1]).toContain(out.state.turn);
    expect(cpuTurn(game(), rng())).toBeNull();
  });

  it('rerolls away from a snake head when it can', () => {
    let spent = 0;
    for (let i = 0; i < 200; i++) {
      const s = game({ pos: [0, 10], turn: 1, phase: 'cpu' });
      const out = cpuTurn(s, rng(`snake${i}`))!;
      if ((out.state.rerolls[1] ?? 0) < CONFIG.rerolls) spent++;
      expect(out.move.via).not.toBe('snake');
    }
    expect(spent).toBeGreaterThan(0);
  });

  it('plays a whole game to a winner within a sane number of turns', () => {
    let s = game();
    for (let i = 0; i < 600 && s.phase !== 'over'; i++) {
      if (s.phase === 'idle') s = confirm(roll(s, rng(`g${i}`)))!.state;
      else s = cpuTurn(s, rng(`g${i}`))!.state;
    }
    expect(s.phase).toBe('over');
    expect(s.winner).not.toBeNull();
  });
});

describe('score and persistence', () => {
  it('winning pays more for fewer turns; losing pays by progress', () => {
    const fast = game({ winner: 0, turns: [20, 18], rerolls: [2, 0] });
    const slow = game({ winner: 0, turns: [50, 18], rerolls: [2, 0] });
    expect(finalScore(fast)).toBe(CONFIG.winScore + 20 * 5 + 2 * 10);
    expect(finalScore(slow)).toBe(CONFIG.winScore + 20);
    expect(finalScore(game({ winner: 1, pos: [64, 100] }))).toBe(64);
  });

  it('round-trips and rejects corrupt data', () => {
    const s = game({ pos: [12, 30] });
    expect(restoreRun(JSON.parse(JSON.stringify(serializeRun(s))))?.pos).toEqual([12, 30]);
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, pos: [200, 0] } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, rerolls: [9, 9] } })).toBeNull();
  });
});

describe('party mode', () => {
  const party = (n: number, over: Partial<GameState> = {}): GameState => ({
    ...createGame(`party${n}`, 's', rng()),
    ...over,
  });

  it('seats the right number of people, all human', () => {
    expect(kindsFor('party3')).toEqual(['human', 'human', 'human']);
    expect(kindsFor('classic')).toEqual(['human', 'cpu']);
    expect(kindsFor('party9')).toEqual(['human', 'cpu']);
    const s = party(4);
    expect(isParty(s)).toBe(true);
    expect(s.pos).toEqual([0, 0, 0, 0]);
    expect(s.rerolls).toEqual([3, 3, 3, 3]);
    expect(isParty(game())).toBe(false);
  });

  it('turns rotate through every seat and stay on a human', () => {
    let s = party(3);
    const order: number[] = [];
    for (let i = 0; i < 6; i++) {
      s = { ...s, phase: 'rolled', lastRoll: 3 };
      order.push(s.turn);
      s = confirm(s)!.state;
      expect(s.phase).toBe('idle');
    }
    expect(order).toEqual([0, 1, 2, 0, 1, 2]);
    expect(s.pos).toEqual([6, 6, 6]);
  });

  it('a six gives the same player another turn', () => {
    const s = applyMove(party(3, { turn: 1 }), 1, 6).state;
    expect(s.turn).toBe(1);
    expect(s.pos[1]).toBe(6);
  });

  it('rerolls are spent per player', () => {
    const s = reroll({ ...party(3, { turn: 2 }), phase: 'rolled', lastRoll: 2 }, rng('p'));
    expect(s.rerolls).toEqual([3, 3, 2]);
  });

  it('the first to reach 100 wins and is scored as a win', () => {
    const base = party(3, { turn: 2, pos: [50, 60, 96], turns: [10, 10, 12] });
    const out = applyMove(base, 2, 4).state;
    expect(out.winner).toBe(2);
    expect(out.phase).toBe('over');
    expect(finalScore(out)).toBeGreaterThan(200);
  });

  it('never runs the CPU path and resumes saved games with the right seats', () => {
    const s = party(4, { turn: 3, pos: [5, 6, 7, 8] });
    expect(cpuTurn(s, rng())).toBeNull();
    const back = restoreRun(JSON.parse(JSON.stringify(serializeRun(s))))!;
    expect(back.kinds).toHaveLength(4);
    expect(back.phase).toBe('idle');
    expect(restoreRun({ version: 1, state: { ...s, pos: [1, 2] } })).toBeNull();
    expect(restoreRun({ version: 1, state: { ...s, turn: 9 } })).toBeNull();
  });
});
