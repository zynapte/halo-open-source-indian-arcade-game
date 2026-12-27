export type Direction = 'up' | 'down' | 'left' | 'right';

export type GameMode = 'levels' | 'blitz' | 'daily';

export interface Cell {
  readonly r: number;
  readonly c: number;
}

export interface ArrowEntity {
  readonly id: string;
  readonly cells: readonly Cell[];
  readonly dir: Direction;
  readonly colorIndex: number;
}

export interface BoardState {
  readonly rows: number;
  readonly cols: number;
  readonly arrows: readonly ArrowEntity[];
  readonly history: readonly (readonly ArrowEntity[])[];
  readonly initialArrows: readonly ArrowEntity[];
  readonly moves: number;
  readonly lives: number;
  readonly maxLives: number;
}

export interface LevelDef {
  readonly roomNumber: number;
  readonly title: string;
  readonly rows: number;
  readonly cols: number;
  readonly arrows: readonly ArrowEntity[];
}

export type StepOutcome =
  | {
      readonly kind: 'escaped';
      readonly arrow: ArrowEntity;
      readonly rayLength: number;
      readonly cleared: boolean;
    }
  | {
      readonly kind: 'blocked';
      readonly arrow: ArrowEntity;
      readonly blockerCell: Cell;
      readonly livesLeft: number;
    }
  | {
      readonly kind: 'none';
    };
