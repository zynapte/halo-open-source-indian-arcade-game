import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { bestSelection } from '../src/logic/hint';
import {
  canPop,
  clearSelection,
  createGame,
  popSelection,
  selectedSum,
  spawnIntervalMs,
  tick,
  toggleTile,
  useHint,
} from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import { idOf, rng, stateWith, tilesFrom } from './helpers';

const select = (state: ReturnType<typeof stateWith>, ...cells: [number, number][]) =>
  cells.reduce((s, [r, c]) => toggleTile(s, idOf(s, r, c)), state);
const BOTTOM = CONFIG.rows - 1;

describe('selection', () => {
  it('toggles tiles and sums the selection', () => {
    let state = stateWith(['235']);
    state = select(state, [BOTTOM, 0], [BOTTOM, 1]);
    expect(selectedSum(state)).toBe(5);
    expect(canPop(state)).toBe(true);
    state = toggleTile(state, idOf(state, BOTTOM, 1));
    expect(selectedSum(state)).toBe(2);
  });

  it('refuses more than the maximum selection and unknown ids', () => {
    let state = stateWith(['11111', '11111']);
    for (const t of state.tiles) state = toggleTile(state, t.id);
    expect(state.selected).toHaveLength(CONFIG.maxSelection);
    expect(toggleTile(state, 9999)).toBe(state);
  });

  it('clear drops the selection', () => {
    const state = select(stateWith(['23']), [BOTTOM, 0]);
    expect(clearSelection(state).selected).toEqual([]);
  });
});

describe('popSelection', () => {
  it('pops a prime sum: scores, removes tiles and settles the board', () => {
    const state = select(stateWith(['4....', '23...']), [BOTTOM, 0], [BOTTOM, 1]);
    const out = popSelection(state);
    expect(out.kind).toBe('prime');
    expect(out.sum).toBe(5);
    expect(out.points).toBe(10);
    expect(out.removed).toHaveLength(2);
    expect(out.bonus).toBe(CONFIG.newPrimeBonus);
    expect(out.state.score).toBe(10 + CONFIG.newPrimeBonus);
    expect(out.state.tiles.find((t) => t.value === 4)?.row).toBe(BOTTOM);
    expect(out.state.selected).toEqual([]);
    expect(out.state.primesPopped).toBe(1);
    expect(out.state.highestPrime).toBe(5);
  });

  it('a wrong sum breaks the combo and costs spawn time, scoring nothing', () => {
    const base = stateWith(['44'], { combo: 3, comboMs: 1000, spawnMs: 3000 });
    const out = popSelection(select(base, [BOTTOM, 0], [BOTTOM, 1]));
    expect(out.kind).toBe('invalid');
    expect(out.state.score).toBe(0);
    expect(out.state.combo).toBe(0);
    expect(out.state.spawnMs).toBe(3000 - CONFIG.invalidPenaltyMs);
    expect(out.state.selected).toEqual([]);
  });

  it('chains combos inside the window and restarts them after it', () => {
    let state = stateWith(['2222']);
    state = popSelection(select(state, [BOTTOM, 0])).state;
    expect(state.combo).toBe(1);
    state = popSelection(select(state, [BOTTOM, 1])).state;
    expect(state.combo).toBe(2);
    expect(state.bestCombo).toBe(2);
    state = { ...state, comboMs: 0 };
    state = popSelection(select(state, [BOTTOM, 2])).state;
    expect(state.combo).toBe(1);
  });

  it('big pops (4+ tiles or a prime of 23+) buy relief time before the next row', () => {
    const four = stateWith(['9....', '1123.'], { spawnMs: 1000 });
    const bigGroup = popSelection(select(four, [BOTTOM, 0], [BOTTOM, 1], [BOTTOM, 2], [BOTTOM, 3]));
    expect(bigGroup.kind).toBe('prime');
    expect(bigGroup.state.spawnMs).toBe(1000 + CONFIG.reliefMs);
    const small = popSelection(
      select(stateWith(['9....', '23...'], { spawnMs: 1000 }), [BOTTOM, 0], [BOTTOM, 1]),
    );
    expect(small.state.spawnMs).toBe(1000);
    const bigPrime = stateWith(['99995'], { spawnMs: 1000 });
    const prime23 = popSelection(select(bigPrime, [BOTTOM, 0], [BOTTOM, 1], [BOTTOM, 4]));
    expect(prime23.sum).toBe(23);
    expect(prime23.state.spawnMs).toBe(1000 + CONFIG.reliefMs);
  });

  it('does nothing with an empty selection or after game over', () => {
    expect(popSelection(stateWith(['23'])).kind).toBe('empty');
    const over = { ...select(stateWith(['2']), [BOTTOM, 0]), status: 'over' as const };
    expect(popSelection(over).kind).toBe('empty');
  });

  it('earns a hint charge every few primes, capped', () => {
    let state = stateWith(['22222'], { primesPopped: CONFIG.primesPerHint - 1, hints: 1 });
    state = popSelection(select(state, [BOTTOM, 0])).state;
    expect(state.hints).toBe(2);
    const full = stateWith(['22222'], {
      primesPopped: CONFIG.primesPerHint - 1,
      hints: CONFIG.hintsMax,
    });
    expect(popSelection(select(full, [BOTTOM, 0])).state.hints).toBe(CONFIG.hintsMax);
  });
});

describe('hints', () => {
  it('finds the best prime group and a hinted pop scores half', () => {
    const tiles = tilesFrom(['4695']);
    const best = bestSelection(tiles);
    expect(best).not.toBeNull();
    expect(best!.sum).toBeGreaterThan(0);
    const state = stateWith(['4695']);
    const hinted = useHint(state);
    expect(hinted.hints).toBe(state.hints - 1);
    expect(hinted.assisted).toBe(true);
    const plain = popSelection({ ...hinted, assisted: false });
    const assisted = popSelection(hinted);
    expect(assisted.points).toBe(Math.round(plain.points * CONFIG.assistedScoreShare));
  });

  it('returns null when nothing sums to a prime and refuses without charges', () => {
    expect(bestSelection(tilesFrom(['4']))).toBeNull();
    expect(useHint(stateWith(['4'])).assisted).toBe(false);
    expect(useHint(stateWith(['23'], { hints: 0 })).selected).toEqual([]);
  });

  it('deselecting a hinted tile removes the assist', () => {
    const hinted = useHint(stateWith(['23']));
    const first = hinted.selected[0]!;
    expect(toggleTile(hinted, first).assisted).toBe(false);
  });
});

describe('tick', () => {
  it('pushes a row when the spawn timer runs out and speeds up with score', () => {
    const state = stateWith(['23'], { spawnMs: 100 });
    const out = tick(state, 150, rng());
    expect(out.rowPushed).toBe(true);
    expect(out.state.tiles.length).toBe(2 + CONFIG.cols);
    expect(out.state.rowsSpawned).toBe(1);
    expect(spawnIntervalMs({ mode: 'classic', primesPopped: 500 })).toBe(CONFIG.minSpawnMs);
    expect(spawnIntervalMs({ mode: 'classic', primesPopped: 0 })).toBe(CONFIG.startSpawnMs);
    expect(spawnIntervalMs({ mode: 'timed', primesPopped: 500 })).toBe(CONFIG.timedMinSpawnMs);
  });

  it('ends the game when a row cannot fit', () => {
    const rows = Array<string>(CONFIG.rows).fill('22222');
    const out = tick(stateWith(rows, { spawnMs: 1 }), 5, rng());
    expect(out.state.status).toBe('over');
    expect(out.state.overReason).toBe('overflow');
    expect(out.rowPushed).toBe(false);
  });

  it('expires the combo and runs the Blitz clock to game over', () => {
    const combo = tick(stateWith(['2'], { combo: 4, comboMs: 500 }), 600, rng()).state;
    expect(combo.combo).toBe(0);
    const timed = stateWith(['2'], { timeLeftMs: 400 }, 'timed');
    const out = tick(timed, 500, rng());
    expect(out.state.status).toBe('over');
    expect(out.state.overReason).toBe('time');
    expect(out.state.timeLeftMs).toBe(0);
  });

  it('is a no-op once over', () => {
    const over = { ...stateWith(['2']), status: 'over' as const };
    expect(tick(over, 1000, rng()).state).toBe(over);
  });

  it('deals identical rows for the same seed regardless of play in between', () => {
    const a = tick(stateWith(['23'], { spawnMs: 1, rowsSpawned: 4 }), 5, rng('seed')).state;
    const b = tick(stateWith(['23'], { spawnMs: 1, rowsSpawned: 4 }), 5, rng('seed')).state;
    expect(a.tiles).toEqual(b.tiles);
  });
});

describe('persistence', () => {
  it('round-trips through JSON', () => {
    const state = createGame('daily', 'daily:2026-01-01', rng());
    const restored = restoreRun(JSON.parse(JSON.stringify(serializeRun(state))));
    expect(restored).toMatchObject({ mode: 'daily', seed: 'daily:2026-01-01', score: 0 });
    expect(restored?.tiles).toEqual(state.tiles);
  });

  it('rejects corrupt data', () => {
    const good = serializeRun(createGame('classic', 's', rng()));
    expect(restoreRun(null)).toBeNull();
    expect(restoreRun({ ...good, version: 2 } as never)).toBeNull();
    expect(
      restoreRun({ ...good, state: { ...good.state, tiles: [{ id: 1 }] } } as never),
    ).toBeNull();
    const dup = {
      ...good,
      state: { ...good.state, tiles: [good.state.tiles[0]!, { ...good.state.tiles[0]!, id: 99 }] },
    };
    expect(restoreRun(dup)).toBeNull();
    expect(restoreRun({ ...good, state: { ...good.state, hints: 99 } })).toBeNull();
  });
});
