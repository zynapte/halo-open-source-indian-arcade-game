import { describe, expect, it } from 'vitest';
import { packRun, unpackRun } from '../src/run-snapshot';

const fresh = () => ({
  score: 0,
  alive: true,
  items: [] as number[],
  current: null as object | null,
});
const run = { mode: 'classic', seed: 's', elapsedMs: 10, state: { ...fresh(), score: 7 } };

describe('run snapshot', () => {
  it('round-trips through JSON as a detached copy', () => {
    const packed = packRun(run);
    expect(unpackRun(JSON.parse(JSON.stringify(packed)), fresh)).toEqual(run);
    expect(packed.state).not.toBe(run.state);
  });

  it('keeps a field that started as null and now holds a number or a string', () => {
    for (const current of [2, 'card-1']) {
      const saved = { ...run, state: { ...run.state, current } };
      expect(unpackRun(saved, fresh)).toEqual(saved);
    }
  });

  it('rejects broken data', () => {
    const bad = [
      null,
      'x',
      {},
      { ...run, mode: 1 },
      { ...run, elapsedMs: null },
      { ...run, state: { ...run.state, score: null } },
      { ...run, state: { ...run.state, items: {} } },
      { ...run, state: { score: 1 } },
    ];
    for (const saved of bad) expect(unpackRun(saved, fresh)).toBeNull();
  });
});
