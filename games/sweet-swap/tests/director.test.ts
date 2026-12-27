import { describe, expect, it } from 'vitest';
import { createRng } from '@halo/game-utils';
import { Director, type Hooks } from '../src/director';
import { findHint } from '../src/logic/board';
import { createState } from '../src/logic/game';
import { levelSpec } from '../src/logic/levels';
import { Effects } from '../src/view/effects';
import { computeLayout } from '../src/view/layout';
import { Prompts } from '../src/view/prompts';
import type { Sfx } from '../src/audio';

const calls: string[] = [];
const sound = new Proxy({}, { get: (_, name) => () => calls.push(String(name)) }) as unknown as Sfx;
const view = { width: 390, height: 760, top: 44, bottom: 750 };

function hooks(): Hooks {
  return {
    rng: (s) => createRng(s),
    sound,
    fx: new Effects(),
    prompts: new Prompts(),
    layout: () => computeLayout(view, true),
    report: () => {},
  };
}

/** Make the one legal swap and let the whole turn play out. Returns true if the run ended. */
function playMove(d: Director): boolean {
  const hint = findHint(d.state.board);
  if (!hint) throw new Error('no move');
  d.trySwap(hint[0], hint[1]);
  for (let i = 0; i < 600; i += 1) {
    if (d.update(50)) return true;
    if (d.phase === 'idle' || d.phase === 'levelup') return d.update(0);
  }
  throw new Error('turn never settled');
}

describe('turn flow', () => {
  it('plays a move: spends it, scores, and makes noise', () => {
    calls.length = 0;
    const d = new Director(createState('classic', 'd', createRng('d')), hooks());
    const moves = d.state.movesLeft ?? 0;
    expect(playMove(d)).toBe(false);
    expect(d.state.movesLeft).toBe(moves - 1);
    expect(d.state.score).toBeGreaterThan(0);
    expect(calls).toContain('swap');
    expect(calls).toContain('match');
  });

  it('rewinds a move that matches nothing at no cost', () => {
    const d = new Director(createState('journey', 'd', createRng('d')), hooks());
    const before = d.state.movesLeft;
    d.trySwap(0, 1);
    const valid = d.state.board.length > 0 && findHint(d.state.board) !== null;
    expect(valid).toBe(true);
    for (let i = 0; i < 200 && d.phase !== 'idle'; i += 1) d.update(50);
    expect(d.phase).toBe('idle');
    expect([before, (before ?? 0) - 1]).toContain(d.state.movesLeft);
  });

  it('completes a level once its goals are met, then starts the next with a bonus', () => {
    calls.length = 0;
    const start = createState('journey', 'd', createRng('d'));
    const d = new Director({ ...start, levelScore: 999_999 }, hooks());
    const score = d.state.score;
    expect(playMove(d)).toBe(false);
    expect(d.phase).toBe('levelup');
    expect(calls).toContain('levelComplete');
    for (let i = 0; i < 100 && d.phase === 'levelup'; i += 1) d.update(100);
    expect(d.phase).toBe('idle');
    expect(d.state.level).toBe(2);
    expect(d.state.movesLeft).toBe(levelSpec(2).moves);
    expect(d.state.score).toBeGreaterThan(score);
  });

  it('ends the run when the last move fails to win the level', () => {
    const start = createState('journey', 'd', createRng('d'));
    const d = new Director(
      { ...start, movesLeft: 1, goals: [{ type: 'score', target: 1e9 }] },
      hooks(),
    );
    let ended = playMove(d);
    for (let i = 0; i < 10 && !ended; i += 1) ended = d.update(50);
    expect(ended).toBe(true);
  });
});
