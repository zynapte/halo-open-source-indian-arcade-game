import { findEquations } from './equations';
import type {
  BlockEntity,
  BlockValue,
  BoardState,
  Direction,
  LevelDefinition,
  OperatorSymbol,
  Point,
  StepOutcome,
  TileType,
  UndoSnapshot,
} from './types';

const CHAR_OP_MAP: Record<string, OperatorSymbol> = {
  '+': '+',
  '-': '-',
  x: '×',
  '×': '×',
  '/': '÷',
  '÷': '÷',
  '=': '=',
};

export function dirDelta(dir: Direction): Point {
  if (dir === 'up') return { x: 0, y: -1 };
  if (dir === 'down') return { x: 0, y: 1 };
  if (dir === 'left') return { x: -1, y: 0 };
  return { x: 1, y: 0 };
}

function parseCellChar(
  ch: string,
  x: number,
  y: number,
  blocks: BlockEntity[],
): { tile: TileType; isPlayer: boolean } {
  if (ch === '#') return { tile: 'wall', isPlayer: false };
  if (ch === 'G') return { tile: 'goal', isPlayer: false };
  if (ch === 'B') return { tile: 'floor', isPlayer: true };
  if (ch >= '0' && ch <= '9') {
    blocks.push({ id: `b_${x}_${y}`, kind: 'digit', value: ch as BlockValue, x, y });
    return { tile: 'floor', isPlayer: false };
  }
  const op = CHAR_OP_MAP[ch];
  if (op) {
    blocks.push({ id: `b_${x}_${y}`, kind: 'operator', value: op, x, y });
  }
  return { tile: 'floor', isPlayer: false };
}

export function createBoardFromLevel(level: LevelDefinition): BoardState {
  const height = level.map.length;
  const width = level.map[0]?.length ?? 0;
  const tiles: TileType[][] = [];
  const blocks: BlockEntity[] = [];
  let player: Point = { x: 1, y: 1 };

  for (let y = 0; y < height; y += 1) {
    const row: TileType[] = [];
    const line = level.map[y] ?? '';
    for (let x = 0; x < width; x += 1) {
      const char = line[x] ?? '#';
      const parsed = parseCellChar(char, x, y, blocks);
      row.push(parsed.tile);
      if (parsed.isPlayer) player = { x, y };
    }
    tiles.push(row);
  }

  return {
    levelId: level.id,
    title: level.title,
    tier: level.tier,
    par: level.par,
    width,
    height,
    tiles,
    player,
    facing: 'down',
    blocks,
    requiredEquations: level.requiredEquations,
    equationsRemaining: level.requiredEquations,
    bustedCount: 0,
    moves: 0,
    chestUnlocked: level.requiredEquations <= 0,
    won: false,
    undoStack: [],
  };
}

function cloneBlocks(blocks: BlockEntity[]): BlockEntity[] {
  return blocks.map((b) => ({ ...b }));
}

function createSnapshot(board: BoardState): UndoSnapshot {
  return {
    player: { ...board.player },
    facing: board.facing,
    blocks: cloneBlocks(board.blocks),
    equationsRemaining: board.equationsRemaining,
    bustedCount: board.bustedCount,
    moves: board.moves,
    chestUnlocked: board.chestUnlocked,
  };
}

function isWalkableTile(board: BoardState, x: number, y: number): boolean {
  if (y < 0 || y >= board.height || x < 0 || x >= board.width) return false;
  return board.tiles[y]?.[x] !== 'wall';
}

function findBlockAt(blocks: BlockEntity[], x: number, y: number): BlockEntity | undefined {
  return blocks.find((b) => b.x === x && b.y === y);
}

function resolveBusts(board: BoardState): ReturnType<typeof findEquations> {
  const matches = findEquations(board.blocks, board.width, board.height);
  if (matches.length === 0) return [];
  const bustedIds = new Set<string>();
  for (const m of matches) {
    for (const blk of m.blocks) bustedIds.add(blk.id);
  }
  board.blocks = board.blocks.filter((b) => !bustedIds.has(b.id));
  board.bustedCount += matches.length;
  board.equationsRemaining = Math.max(0, board.equationsRemaining - matches.length);
  if (board.equationsRemaining === 0) board.chestUnlocked = true;
  return matches;
}

const stopped = (blocked: boolean, won: boolean): StepOutcome => ({
  moved: false,
  pushed: false,
  blocked,
  busted: [],
  unlockedChest: false,
  won,
});

/** Pushes the block one tile on, saving an undo snapshot first. False when something is in the way. */
function pushBlock(board: BoardState, block: BlockEntity, d: { x: number; y: number }): boolean {
  const bx = block.x + d.x;
  const by = block.y + d.y;
  if (!isWalkableTile(board, bx, by) || findBlockAt(board.blocks, bx, by)) return false;
  board.undoStack.push(createSnapshot(board));
  block.x = bx;
  block.y = by;
  return true;
}

export function stepBoard(board: BoardState, dir: Direction): StepOutcome {
  if (board.won) return stopped(false, true);
  board.facing = dir;
  const d = dirDelta(dir);
  const nx = board.player.x + d.x;
  const ny = board.player.y + d.y;
  if (!isWalkableTile(board, nx, ny)) return stopped(true, false);
  const targetBlock = findBlockAt(board.blocks, nx, ny);
  if (targetBlock) {
    if (!pushBlock(board, targetBlock, d)) return stopped(true, false);
  } else {
    board.undoStack.push(createSnapshot(board));
  }
  board.player = { x: nx, y: ny };
  board.moves += 1;
  const wasUnlocked = board.chestUnlocked;
  const busted = resolveBusts(board);
  const unlockedChest = !wasUnlocked && board.chestUnlocked;
  if (board.tiles[ny]?.[nx] === 'goal' && board.chestUnlocked) board.won = true;
  return {
    moved: true,
    pushed: Boolean(targetBlock),
    blocked: false,
    busted,
    unlockedChest,
    won: board.won,
  };
}

export function undoBoard(board: BoardState): boolean {
  const prev = board.undoStack.pop();
  if (!prev) return false;
  board.player = { ...prev.player };
  board.facing = prev.facing;
  board.blocks = cloneBlocks(prev.blocks);
  board.equationsRemaining = prev.equationsRemaining;
  board.bustedCount = prev.bustedCount;
  board.moves = prev.moves;
  board.chestUnlocked = prev.chestUnlocked;
  board.won = false;
  return true;
}

export function computeStars(moves: number, par: number): number {
  if (moves <= par) return 3;
  if (moves <= Math.ceil(par * 1.45)) return 2;
  return 1;
}
