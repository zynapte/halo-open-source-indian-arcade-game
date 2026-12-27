import { describe, expect, it, vi } from 'vitest';
import { createRng } from '@halo/game-utils';
import { waveFrequency } from '../src/audio';
import { startRun, tap } from '../src/logic/game';
import { bestPlan } from '../src/logic/solver';
import { CONFIG } from '../src/config';
import { cellAt, computeLayout } from '../src/view/layout';
import { Stage } from '../src/view/stage';
import { manifest } from '../src/manifest';
import { resolveTap } from '../src/logic/chain';
import { boardFrom } from './helpers';

describe('layout', () => {
  it('fits the board inside a phone screen with room for the HUD and legend', () => {
    const layout = computeLayout(390, 844);
    expect(layout.board.x).toBeGreaterThanOrEqual(0);
    expect(layout.board.x + layout.board.w).toBeLessThanOrEqual(390);
    expect(layout.legend.y + layout.legend.h).toBeLessThanOrEqual(844);
    expect(layout.board.y).toBeGreaterThanOrEqual(layout.hud.y + layout.hud.h);
  });

  it('maps canvas points to cells and rejects points outside the board', () => {
    const layout = computeLayout(390, 844);
    const { board, cell } = layout;
    expect(cellAt(layout, board.x + cell * 2.5, board.y + cell * 3.5)).toEqual({ x: 2, y: 3 });
    expect(cellAt(layout, board.x - 1, board.y)).toBeNull();
    expect(cellAt(layout, board.x, board.y + board.h + 1)).toBeNull();
  });
});

describe('audio', () => {
  it('each wave is a higher note, running up a pentatonic scale', () => {
    const notes = Array.from({ length: 6 }, (_, i) => waveFrequency(i));
    expect([...notes].sort((a, b) => a - b)).toEqual(notes);
    expect(notes[5]).toBeCloseTo((notes[0] as number) * 2, 5);
  });
});

describe('Stage animation', () => {
  const chain = () => resolveTap(boardFrom(['5', '2', '4']), { x: 0, y: 6 }, 11)!;

  it('plays waves in order, fires hooks, removes popped sprites and lands fallers', () => {
    const stage = new Stage();
    stage.sync(boardFrom(['5', '2', '4']));
    const onWave = vi.fn();
    const done = vi.fn();
    stage.playChain(chain(), { onWave }, done);
    expect(stage.busy).toBe(true);
    stage.update(10);
    expect(onWave).toHaveBeenCalledTimes(1);
    stage.update(CONFIG.timing.waveMs);
    expect(onWave).toHaveBeenCalledTimes(2);
    stage.update(5000);
    expect(done).toHaveBeenCalledTimes(1);
    expect(stage.busy).toBe(false);
    expect([...stage.sprites.values()].map((s) => s.value)).toEqual([5]);
    expect([...stage.sprites.values()][0]?.row).toBeCloseTo(6, 5);
    expect(stage.rings).toHaveLength(0);
    expect(stage.floats).toHaveLength(0);
  });

  it('shows a growing chain counter that clears when the cascade ends', () => {
    const stage = new Stage();
    stage.sync(boardFrom(['5', '2', '4']));
    stage.playChain(chain(), { onWave: () => {} }, () => {});
    stage.update(10);
    expect(stage.chain.count).toBe(1);
    stage.update(CONFIG.timing.waveMs);
    expect(stage.chain.count).toBe(2);
    expect(stage.chain.alpha).toBeGreaterThan(0);
    stage.update(5000);
    expect(stage.chain.count).toBe(0);
  });

  it('drops a new board in from above and calls back when it lands', () => {
    const stage = new Stage();
    const board = boardFrom(['23']);
    const done = vi.fn();
    stage.dropIn(board, done);
    expect([...stage.sprites.values()].every((s) => s.row < 0)).toBe(true);
    stage.update(5000);
    expect(done).toHaveBeenCalledTimes(1);
    expect([...stage.sprites.values()].every((s) => Math.abs(s.row - 6) < 1e-6)).toBe(true);
  });
});

describe('full run flow', () => {
  it('a complete level played from the solver plan ends cleared with the goal met', () => {
    let state = startRun(createRng('flow'), 'flow');
    const plan = bestPlan(state.board, state.target, CONFIG.tapsPerLevel);
    plan.taps.forEach((pos) => (state = tap(state, pos).state));
    expect(state.levelScore).toBeGreaterThanOrEqual(state.goal);
  });

  it('manifest exposes classic and daily modes', () => {
    expect(manifest.modes.map((m) => m.id)).toEqual(['classic', 'daily']);
  });
});
