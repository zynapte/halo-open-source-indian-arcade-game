export type GameModeId = 'levels' | 'blitz' | 'daily';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type TileType = 'wall' | 'floor' | 'goal';

export type BlockKind = 'digit' | 'operator';

export type OperatorSymbol = '+' | '-' | '×' | '÷' | '=';

export type BlockValue = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | OperatorSymbol;

export interface Point {
  x: number;
  y: number;
}

export interface BlockEntity {
  id: string;
  kind: BlockKind;
  value: BlockValue;
  x: number;
  y: number;
}

export interface EquationMatch {
  expression: string;
  orientation: 'horizontal' | 'vertical';
  blocks: BlockEntity[];
}

export interface UndoSnapshot {
  player: Point;
  facing: Direction;
  blocks: BlockEntity[];
  equationsRemaining: number;
  bustedCount: number;
  moves: number;
  chestUnlocked: boolean;
}

export interface BoardState {
  levelId: string;
  title: string;
  tier: string;
  par: number;
  width: number;
  height: number;
  tiles: TileType[][];
  player: Point;
  facing: Direction;
  blocks: BlockEntity[];
  requiredEquations: number;
  equationsRemaining: number;
  bustedCount: number;
  moves: number;
  chestUnlocked: boolean;
  won: boolean;
  undoStack: UndoSnapshot[];
}

export interface LevelDefinition {
  id: string;
  number: number;
  title: string;
  tier: string;
  par: number;
  requiredEquations: number;
  hint: string;
  map: string[];
}

export interface LevelProgressRecord {
  stars: number;
  bestMoves: number;
}

export interface CampaignProgress {
  unlockedLevel: number;
  levels: Record<string, LevelProgressRecord>;
  blitzBestScore: number;
  blitzBestRooms: number;
  dailyCompleted: Record<string, { moves: number; date: string }>;
}

export interface StepOutcome {
  moved: boolean;
  pushed: boolean;
  blocked: boolean;
  busted: EquationMatch[];
  unlockedChest: boolean;
  won: boolean;
}
