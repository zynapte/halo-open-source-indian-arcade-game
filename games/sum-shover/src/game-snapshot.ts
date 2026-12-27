import { motionReduced } from '@halo/game-utils';
import type {
  BoardState,
  Direction,
  EquationMatch,
  GameModeId,
  LevelDefinition,
  Point,
} from './logic/types';
import type { TopHudInfo } from './view/hud';
import type { BoardLayout } from './view/layout';
import type { ParticleSystem } from './view/particles';

export interface BillyHudSnapshot {
  mode: GameModeId;
  levelNumber: number;
  title: string;
  tier: string;
  hint: string;
  moves: number;
  par: number;
  equationsRemaining: number;
  requiredEquations: number;
  bustedCount: number;
  chestUnlocked: boolean;
  won: boolean;
  canUndo: boolean;
  muted: boolean;
  blitzTimeLeft: number;
  blitzScore: number;
  blitzRoomsCleared: number;
  blitzOver: boolean;
  dailyDateKey: string;
  lastBustedExpression: string | null;
}

export interface SavedBillyState {
  mode: GameModeId;
  levelNumber: number;
  board: BoardState;
  blitzTimeLeft: number;
  blitzScore: number;
  blitzRoomsCleared: number;
}

export interface BillySaveData extends SavedBillyState {
  totalScore: number;
  /** The room as generated; absent in saves from before rooms were generated. */
  levelDef?: LevelDefinition;
}

export interface HudBuildInput {
  mode: GameModeId;
  levelDef: LevelDefinition;
  board: BoardState;
  muted: boolean;
  blitzTimeLeft: number;
  blitzScore: number;
  blitzRoomsCleared: number;
  blitzOver: boolean;
  lastBustedExpression: string | null;
}

export interface StepSnapshot {
  prevPlayer: Point;
  prevBlocks: Map<string, Point>;
}

/** Positions before a move or undo, so the renderer can tween from them. */
export function captureStep(board: BoardState): StepSnapshot {
  return { prevPlayer: { ...board.player }, prevBlocks: captureBlockPositions(board.blocks) };
}

export function captureBlockPositions(blocks: BoardState['blocks']): Map<string, Point> {
  const map = new Map<string, Point>();
  for (const b of blocks) map.set(b.id, { x: b.x, y: b.y });
  return map;
}

export function emitBustParticles(
  particles: ParticleSystem,
  layout: BoardLayout,
  busted: EquationMatch[],
): void {
  if (motionReduced()) return;
  for (const match of busted) {
    const mid = match.blocks[Math.floor(match.blocks.length / 2)];
    if (!mid) continue;
    const cx = layout.boardX + (mid.x + 0.5) * layout.tileSize;
    const cy = layout.boardY + (mid.y + 0.5) * layout.tileSize;
    particles.spawnEquationBurst(cx, cy, `${match.expression}  BUST!`);
  }
}

export function resolveSwipeDir(dx: number, dy: number): Direction {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

/** Swipe direction from a drag, or null when the drag was too short. */
export function resolveSwipe(at: Point, from: Point, minPx: number): Direction | null {
  const dx = at.x - from.x;
  const dy = at.y - from.y;
  return Math.max(Math.abs(dx), Math.abs(dy)) >= minPx ? resolveSwipeDir(dx, dy) : null;
}

export function packBillySave(data: {
  mode: GameModeId;
  levelNumber: number;
  board: BoardState;
  blitzTimeLeft: number;
  blitzScore: number;
  blitzRoomsCleared: number;
  totalScore: number;
  levelDef: LevelDefinition;
}): unknown {
  return {
    mode: data.mode,
    levelNumber: data.levelNumber,
    board: JSON.parse(JSON.stringify(data.board)) as BoardState,
    blitzTimeLeft: data.blitzTimeLeft,
    blitzScore: data.blitzScore,
    blitzRoomsCleared: data.blitzRoomsCleared,
    totalScore: data.totalScore,
    levelDef: data.levelDef,
  };
}

export function parseBillySave(saved: unknown): BillySaveData | null {
  if (!saved || typeof saved !== 'object') return null;
  const s = saved as Partial<BillySaveData>;
  if (!s.mode || !s.board) return null;
  return {
    mode: s.mode,
    levelNumber: s.levelNumber ?? 1,
    board: JSON.parse(JSON.stringify(s.board)) as BoardState,
    blitzTimeLeft: s.blitzTimeLeft ?? 180,
    blitzScore: s.blitzScore ?? 0,
    blitzRoomsCleared: s.blitzRoomsCleared ?? 0,
    totalScore: s.totalScore ?? 0,
    levelDef: s.levelDef,
  };
}

export interface TopHudBuildOptions {
  mode: string;
  levelDef: LevelDefinition;
  board: BoardState;
  blitz: { roomsCleared: number; timeLeft: number; score: number };
  lastBusted: string | null;
}

export function createTopHudInfo(opts: TopHudBuildOptions): TopHudInfo {
  const { mode, levelDef, board, blitz, lastBusted } = opts;
  const hint = lastBusted ?? levelDef.hint;
  const progress = {
    done: board.requiredEquations - board.equationsRemaining,
    total: board.requiredEquations,
  };
  const canUndo = board.undoStack.length > 0;
  if (mode === 'blitz') {
    return {
      label: `ROOM ${blitz.roomsCleared + 1}`,
      title: `${blitz.score} pts`,
      statLabel: 'TIME LEFT',
      stat: formatClock(blitz.timeLeft),
      timer: { low: blitz.timeLeft <= 15 },
      hint,
      progress,
      canUndo,
    };
  }
  return {
    label: mode === 'daily' ? 'DAILY EQUATION' : `LEVEL ${levelDef.number}`,
    title: levelDef.title,
    statLabel: `MOVES · PAR ${board.par}`,
    stat: String(board.moves),
    hint,
    progress,
    canUndo,
  };
}

function formatClock(sec: number): string {
  const total = Math.max(0, Math.ceil(sec));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Direction from Billy's cell to a tap, or null when the tap lands on Billy himself. */
export function resolveTapDir(at: Point, billy: Point, tileSize: number): Direction | null {
  const dx = at.x - billy.x;
  const dy = at.y - billy.y;
  if (Math.hypot(dx, dy) < tileSize * 0.45) return null;
  return resolveSwipeDir(dx, dy);
}
