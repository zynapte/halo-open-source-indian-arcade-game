import { CONFIG } from '../config';
import { cpuCharges, moveDefender, updateGrips } from './defenders';
import { cpuMove, moveRaider, touchAll } from './raider';
import type { GameState, Input, RaidResult } from './types';

/** What the CPU decides this step, depending on which side it plays. */
export function cpuInput(state: GameState, human: Input): Input {
  if (state.role === 'raid') {
    const charge = cpuCharges(state.defenders, state.raider, state);
    return { move: human.move, charge };
  }
  return { move: cpuMove(state).move, charge: human.charge };
}

function outcome(state: GameState): RaidResult | null {
  if (state.defenders.some((d) => !d.out && d.grip >= CONFIG.gripMs)) return 'tackled';
  if (state.chantMs <= 0) return 'timeout';
  if (state.entered && state.raider.y >= CONFIG.mid) return state.touches > 0 ? 'escaped' : 'safe';
  return null;
}

/** Advance the raid by `dtMs`; returns the new state and how the raid ended, if it did. */
export function step(
  state: GameState,
  dtMs: number,
  input: Input,
): { state: GameState; result: RaidResult | null } {
  if (state.phase !== 'raid') return { state, result: null };
  const go = new Set(input.charge);
  const raider = moveRaider(state, input.move, dtMs / 1000);
  const moved = state.defenders.map((d) => moveDefender(d, raider, go.has(d.id), dtMs));
  const defenders = updateGrips(moved, raider, dtMs);
  const inside = raider.y < CONFIG.mid;
  const next = touchAll({
    ...state,
    raider,
    defenders,
    cooldownMs: Math.max(0, state.cooldownMs - dtMs),
    held: defenders.some((d) => !d.out && d.grip > 0),
    entered: state.entered || inside,
    chantMs: inside ? state.chantMs - dtMs : state.chantMs,
  });
  const result = outcome(next);
  return { state: result === 'timeout' ? { ...next, chantMs: 0 } : next, result };
}
