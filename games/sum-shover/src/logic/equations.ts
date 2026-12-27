import type { BlockEntity, EquationMatch } from './types';

function parseDigit(val: string | undefined): number | null {
  if (!val || val.length !== 1) return null;
  const code = val.charCodeAt(0);
  if (code < 48 || code > 57) return null;
  return code - 48;
}

function applyOp(left: number, op: string | undefined, right: number): number | null {
  if (op === '+') return left + right;
  if (op === '-') return left - right;
  if (op === '×' || op === '*') return left * right;
  if (op === '÷' || op === '/') {
    if (right === 0 || left % right !== 0) return null;
    return left / right;
  }
  return null;
}

function isFiveBlockEquation(vals: string[]): boolean {
  if (vals.length !== 5) return false;
  const [v0, v1, v2, v3, v4] = vals;
  if (v3 === '=') {
    const a = parseDigit(v0);
    const b = parseDigit(v2);
    const c = parseDigit(v4);
    if (a === null || b === null || c === null) return false;
    return applyOp(a, v1, b) === c;
  }
  if (v1 === '=') {
    const c = parseDigit(v0);
    const a = parseDigit(v2);
    const b = parseDigit(v4);
    if (a === null || b === null || c === null) return false;
    return applyOp(a, v3, b) === c;
  }
  return false;
}

export function evaluateEquationValues(vals: string[]): boolean {
  if (vals.length === 3 && vals[1] === '=') {
    const a = parseDigit(vals[0]);
    const b = parseDigit(vals[2]);
    return a !== null && b !== null && a === b;
  }
  return isFiveBlockEquation(vals);
}

function collectLineRun(
  grid: Map<string, BlockEntity>,
  start: { x: number; y: number },
  delta: { dx: number; dy: number },
  limit: number,
): BlockEntity[] {
  const run: BlockEntity[] = [];
  let cx = start.x;
  let cy = start.y;
  while (cx >= 0 && cy >= 0 && (delta.dx > 0 ? cx < limit : cy < limit)) {
    const hit = grid.get(`${cx},${cy}`);
    if (!hit) break;
    run.push(hit);
    cx += delta.dx;
    cy += delta.dy;
  }
  return run;
}

function matchWindowsInRun(
  run: BlockEntity[],
  orientation: 'horizontal' | 'vertical',
): EquationMatch[] {
  const matches: EquationMatch[] = [];
  if (run.length < 5) return matches;
  let i = 0;
  while (i <= run.length - 5) {
    const slice = run.slice(i, i + 5);
    const vals = slice.map((b) => b.value);
    if (isFiveBlockEquation(vals)) {
      matches.push({
        expression: vals.join(' '),
        orientation,
        blocks: slice,
      });
      i += 5;
    } else {
      i += 1;
    }
  }
  return matches;
}

function buildBlockMap(blocks: BlockEntity[]): Map<string, BlockEntity> {
  const map = new Map<string, BlockEntity>();
  for (const b of blocks) map.set(`${b.x},${b.y}`, b);
  return map;
}

function scanAxis(
  grid: Map<string, BlockEntity>,
  outerLen: number,
  innerLen: number,
  orientation: 'horizontal' | 'vertical',
): EquationMatch[] {
  const found: EquationMatch[] = [];
  const delta = orientation === 'horizontal' ? { dx: 1, dy: 0 } : { dx: 0, dy: 1 };
  for (let o = 0; o < outerLen; o += 1) {
    let i = 0;
    while (i < innerLen) {
      const pos = orientation === 'horizontal' ? { x: i, y: o } : { x: o, y: i };
      if (!grid.has(`${pos.x},${pos.y}`)) {
        i += 1;
        continue;
      }
      const run = collectLineRun(grid, pos, delta, innerLen);
      found.push(...matchWindowsInRun(run, orientation));
      i += Math.max(1, run.length);
    }
  }
  return found;
}

export function findEquations(
  blocks: BlockEntity[],
  width: number,
  height: number,
): EquationMatch[] {
  const grid = buildBlockMap(blocks);
  const horizontal = scanAxis(grid, height, width, 'horizontal');
  const vertical = scanAxis(grid, width, height, 'vertical');
  return [...horizontal, ...vertical];
}
