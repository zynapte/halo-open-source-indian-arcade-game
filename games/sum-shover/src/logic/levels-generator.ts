import { createRng } from '@halo/game-utils';
import type { LevelDefinition } from './types';

interface EquationTuple {
  a: string;
  op: string;
  b: string;
  c: string;
}

const VALID_EQUATIONS: EquationTuple[] = [
  { a: '2', op: '+', b: '3', c: '5' },
  { a: '4', op: '+', b: '5', c: '9' },
  { a: '1', op: '+', b: '6', c: '7' },
  { a: '3', op: '+', b: '5', c: '8' },
  { a: '8', op: '-', b: '3', c: '5' },
  { a: '9', op: '-', b: '4', c: '5' },
  { a: '7', op: '-', b: '2', c: '5' },
  { a: '6', op: '-', b: '4', c: '2' },
  { a: '2', op: 'x', b: '4', c: '8' },
  { a: '3', op: 'x', b: '3', c: '9' },
  { a: '2', op: 'x', b: '3', c: '6' },
  { a: '8', op: '/', b: '2', c: '4' },
  { a: '9', op: '/', b: '3', c: '3' },
  { a: '6', op: '/', b: '2', c: '3' },
  { a: '8', op: '/', b: '4', c: '2' },
];

function buildBlitzTemplateA(eq: EquationTuple): string[] {
  return [
    '########',
    '#B.....#',
    `#...${eq.b}..#`,
    `#.${eq.a}${eq.op}.=${eq.c}#`,
    '#......#',
    '#..##..#',
    '#....G.#',
    '########',
  ];
}

function buildBlitzTemplateB(eq: EquationTuple): string[] {
  return [
    '########',
    `#B..${eq.a}..#`,
    `#...${eq.op}..#`,
    `#.${eq.b}....#`,
    '#...=..#',
    `#...${eq.c}..#`,
    '#....G.#',
    '########',
  ];
}

function buildBlitzTemplateC(eq: EquationTuple): string[] {
  return [
    '########',
    '#B.....#',
    `#.${eq.a}.${eq.b}..#`,
    '#.#.#.##',
    `#..${eq.op}.=${eq.c}#`,
    '#......#',
    '#....G.#',
    '########',
  ];
}

export function generateBlitzLevel(roundIndex: number, seedPrefix: string): LevelDefinition {
  const rng = createRng(`${seedPrefix}_blitz_${roundIndex}`);
  const eq = rng.pick(VALID_EQUATIONS);
  const variant = rng.int(0, 2);
  const map =
    variant === 0
      ? buildBlitzTemplateA(eq)
      : variant === 1
        ? buildBlitzTemplateB(eq)
        : buildBlitzTemplateC(eq);
  return {
    id: `blitz-${roundIndex}`,
    number: roundIndex,
    title: `Blitz Room #${roundIndex}`,
    tier: 'Blitz Mode',
    par: 14,
    requiredEquations: 1,
    hint: `Align ${eq.a} ${eq.op} ${eq.b} = ${eq.c} to unlock the chest!`,
    map,
  };
}

export function getUtcDateKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateDailyLevel(dateKey = getUtcDateKey()): LevelDefinition {
  const rng = createRng(`daily_${dateKey}`);
  const eq1 = rng.pick(VALID_EQUATIONS);
  const eq2 = rng.pick(VALID_EQUATIONS);
  const map = [
    '#########',
    '#B......#',
    `#.${eq1.a}${eq1.op}.=${eq1.c}.#`,
    `#...${eq1.b}...#`,
    '#.##.##.#',
    `#...${eq2.b}...#`,
    `#.${eq2.a}${eq2.op}.=${eq2.c}.#`,
    '#......G#',
    '#########',
  ];
  return {
    id: `daily-${dateKey}`,
    number: 1,
    title: `Daily Vault · ${dateKey}`,
    tier: 'Daily Equation',
    par: 22,
    requiredEquations: 2,
    hint: `Daily seed ${dateKey}: push ${eq1.b} up and ${eq2.b} down to unlock the chest.`,
    map,
  };
}
