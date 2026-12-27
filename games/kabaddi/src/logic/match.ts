import type { Rng } from '@halo/game-sdk';
import { CONFIG } from '../config';
import { formation } from './defenders';
import type { GameState, RaidLog, RaidResult, Role, Side, Tally } from './types';

export const roleFor = (raid: number): Role => (raid % 2 === 0 ? 'raid' : 'defend');
const other = (s: Side): Side => (s === 'you' ? 'cpu' : 'you');
const zero = (): Tally => ({ you: 0, cpu: 0 });

export interface Progress {
  mode: string;
  seed: string;
  raid: number;
  points: Tally;
  benched: Tally;
  log: RaidLog[];
}

/** Start raid `raid` with the team that defends it at full formation minus its benched players. */
function freshRaid(base: Progress, rng: Rng): GameState {
  const { raid } = base;
  const role = roleFor(raid);
  const defending: Side = role === 'raid' ? 'cpu' : 'you';
  const own = rng.fork(`plan-${raid}`);
  return {
    ...base,
    role,
    phase: 'raid',
    raider: { ...CONFIG.start, vx: 0, vy: 0, staggerMs: 0 },
    defenders: formation(rng, raid, CONFIG.squad - base.benched[defending]),
    plan: { retreating: false, goal: 1 + Math.floor(own.next() * 2) + (raid > 5 ? 1 : 0) },
    entered: false,
    chantMs: CONFIG.chantMs,
    touches: 0,
    cooldownMs: 0,
    held: false,
    betweenMs: 0,
  };
}

export function createGame(mode: string, seed: string, rng: Rng): GameState {
  return freshRaid({ mode, seed, raid: 0, points: zero(), benched: zero(), log: [] }, rng);
}

/** Rebuild a match from saved progress, starting the saved raid fresh. */
export function resumeGame(saved: Progress, rng: Rng): GameState {
  return freshRaid(saved, rng);
}

export const progressOf = (s: GameState): Progress => ({
  mode: s.mode,
  seed: s.seed,
  raid: s.raid,
  points: { ...s.points },
  benched: { ...s.benched },
  log: s.log.map((l) => ({ ...l, gained: { ...l.gained } })),
});

/** Points for the raider's side and the defence for one finished raid. */
export function raidPoints(
  result: RaidResult,
  touches: number,
  defendersOnCourt: number,
): { raider: number; defence: number } {
  if (result === 'escaped') return { raider: touches, defence: 0 };
  if (result === 'safe') return { raider: 0, defence: 0 };
  const tackle = defendersOnCourt <= CONFIG.superTackleAt ? 2 : 1;
  return { raider: 0, defence: tackle };
}

/** Revive up to `n` of a side's benched players. */
const revive = (benched: Tally, side: Side, n: number): void => {
  benched[side] = Math.max(0, benched[side] - n);
};

/** Apply a finished raid to the match: points, players out, revivals and the all-out bonus. */
export function settle(state: GameState, result: RaidResult): GameState {
  const raiding: Side = state.role === 'raid' ? 'you' : 'cpu';
  const defending = other(raiding);
  const touches = result === 'escaped' ? state.touches : 0;
  const pts = raidPoints(result, touches, state.defenders.filter((d) => !d.out).length);
  const points = { ...state.points };
  const benched = { ...state.benched };
  points[raiding] += pts.raider;
  points[defending] += pts.defence;
  benched[defending] += touches;
  if (pts.defence > 0) benched[raiding] += 1;
  revive(benched, raiding, pts.raider);
  revive(benched, defending, pts.defence);
  const gained = { you: 0, cpu: 0 };
  gained[raiding] = pts.raider;
  gained[defending] = pts.defence;
  const allOut = allOutBonus({ points, benched, gained });
  const entry: RaidLog = { role: state.role, result, touches, gained, allOut };
  return {
    ...state,
    phase: 'between',
    points,
    benched,
    log: [...state.log, entry],
    betweenMs: 0,
  };
}

/** A team with every player out gives the other side bonus points and is revived whole. */
function allOutBonus(t: { points: Tally; benched: Tally; gained: Tally }): boolean {
  let any = false;
  for (const side of ['you', 'cpu'] as const) {
    if (t.benched[side] < CONFIG.squad) continue;
    any = true;
    t.points[other(side)] += CONFIG.allOutBonus;
    t.gained[other(side)] += CONFIG.allOutBonus;
    t.benched[side] = 0;
  }
  return any;
}

/** After the pause between raids: start the next one, or finish the match. */
export function nextRaid(state: GameState, rng: Rng): GameState {
  if (state.phase !== 'between') return state;
  if (state.raid + 1 >= CONFIG.raids) return { ...state, phase: 'over' };
  return freshRaid({ ...progressOf(state), raid: state.raid + 1 }, rng);
}

/** Arcade score: your points count most, and the win and the margin pay extra. */
export function finalScore(points: Tally): number {
  const { perPoint, win, draw, perMargin } = CONFIG.scores;
  const lead = points.you - points.cpu;
  const bonus = lead > 0 ? win + lead * perMargin : lead === 0 ? draw : 0;
  return points.you * perPoint + bonus;
}

export const matchWinner = (p: Tally): Side | 'draw' =>
  p.you > p.cpu ? 'you' : p.you < p.cpu ? 'cpu' : 'draw';
