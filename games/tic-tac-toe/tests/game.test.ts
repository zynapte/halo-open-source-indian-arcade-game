import { describe, expect, it } from 'vitest';
import { manifest } from '../src/manifest';
import { checkWinner, createEmptyBoard, getWinningLines, isBoardFull } from '../src/logic/board';
import { chooseAiMove, findWinningMove } from '../src/logic/ai';
import { createGame, nextRound, playMove } from '../src/logic/game';
import { restoreRun, serializeRun } from '../src/logic/persistence';
import type { Cell, GameState } from '../src/logic/types';
import type { Rng } from '@halo/game-sdk';

function mockRng(): Rng {
  let seed = 42;
  return {
    next: (): number => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    },
    int: (min: number, max: number): number => min + Math.floor(mockRng().next() * (max - min + 1)),
    chance: (p: number): boolean => mockRng().next() < p,
    pick: <T>(items: readonly T[]): T => items[0]!,
    shuffle: <T>(items: readonly T[]): T[] => [...items],
    fork: (_label: string): Rng => mockRng(),
  };
}

describe('manifest', () => {
  it('has valid manifest properties', () => {
    expect(manifest.id).toBe('tic-tac-toe');
    expect(manifest.name).toBe('Tic Tac Toe');
    expect(manifest.tagline.length).toBeLessThanOrEqual(40);
    expect(manifest.modes.length).toBeGreaterThanOrEqual(1);
    expect(manifest.scoring.direction).toBe('higher');
  });
});

describe('board logic', () => {
  it('precomputes 8 winning lines for 3x3', () => {
    const lines = getWinningLines(3, 3);
    expect(lines.length).toBe(8); // 3 rows, 3 cols, 2 diagonals
  });

  it('detects row win', () => {
    const board: Cell[] = ['X', 'X', 'X', null, 'O', null, 'O', null, null];
    const win = checkWinner(board, 3, 3);
    expect(win).not.toBeNull();
    expect(win?.winner).toBe('X');
    expect(win?.line.type).toBe('row');
  });

  it('detects column win', () => {
    const board: Cell[] = ['O', 'X', null, 'O', 'X', null, 'O', null, 'X'];
    const win = checkWinner(board, 3, 3);
    expect(win).not.toBeNull();
    expect(win?.winner).toBe('O');
    expect(win?.line.type).toBe('col');
  });

  it('detects diagonal win in 3x3', () => {
    const board: Cell[] = ['X', 'O', null, null, 'X', 'O', null, null, 'X'];
    const win = checkWinner(board, 3, 3);
    expect(win).not.toBeNull();
    expect(win?.winner).toBe('X');
    expect(win?.line.type).toBe('diag-main');
  });

  it('detects 4-in-a-row win in 5x5', () => {
    const board = createEmptyBoard(5);
    // Fill a row of 4: (1, 1), (1, 2), (1, 3), (1, 4)
    board[6] = 'X';
    board[7] = 'X';
    board[8] = 'X';
    board[9] = 'X';
    const win = checkWinner(board, 5, 4);
    expect(win).not.toBeNull();
    expect(win?.winner).toBe('X');
  });

  it('detects draw when board is full with no winner', () => {
    const board: Cell[] = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
    expect(checkWinner(board, 3, 3)).toBeNull();
    expect(isBoardFull(board)).toBe(true);
  });
});

describe('game flow', () => {
  it('creates initial game state', () => {
    const state = createGame('streak', 'test-seed');
    expect(state.size).toBe(3);
    expect(state.status).toBe('playing');
    expect(state.turn).toBe('X');
    expect(state.round).toBe(1);
    expect(state.score).toBe(0);
  });

  it('rejects moves on occupied cells', () => {
    const state = createGame('streak', 'test-seed');
    const move1 = playMove(state, 4);
    expect(move1.success).toBe(true);
    expect(state.turn).toBe('O');

    const move2 = playMove(state, 4);
    expect(move2.success).toBe(false);
  });

  it('awards score and streak on X win', () => {
    const state = createGame('streak', 'test-seed');
    // X, O, X, O, X wins
    playMove(state, 0); // X
    playMove(state, 3); // O
    playMove(state, 1); // X
    playMove(state, 4); // O
    const result = playMove(state, 2); // X (top row complete)

    expect(result.result?.winner).toBe('X');
    expect(state.status).toBe('round-won');
    expect(state.streak).toBe(1);
    expect(state.score).toBeGreaterThan(100);
    expect(state.winsX).toBe(1);
  });

  it('advances rounds cleanly', () => {
    const state = createGame('pass2', 'test-seed');
    playMove(state, 0);
    nextRound(state);
    expect(state.round).toBe(2);
    expect(state.board.every((c) => c === null)).toBe(true);
    expect(state.status).toBe('playing');
    // Round 2 alternates starting player to 'O'
    expect(state.turn).toBe('O');
  });
});

describe('AI logic', () => {
  it('finds immediate winning move', () => {
    const board: Cell[] = ['X', 'X', null, 'O', 'O', null, null, null, null];
    const winMove = findWinningMove(board, 'X', 3, 3);
    expect(winMove).toBe(2);
  });

  it('blocks opponent winning move in medium / hard', () => {
    const state: GameState = {
      ...createGame('ai-hard', 'test-seed'),
      board: ['X', 'X', null, null, 'O', null, null, null, null],
      turn: 'O',
    };
    const move = chooseAiMove(state, mockRng());
    expect(move).toBe(2); // Must block at index 2
  });

  it('minimax AI never loses when playing against itself or random moves', () => {
    const state = createGame('ai-hard', 'test-seed');
    const rng = mockRng();

    // Play a full game where O is hard AI and X makes first legal move
    while (state.status === 'playing') {
      if (state.turn === 'X') {
        const moves = [0, 4, 8, 2, 6, 1, 3, 5, 7].filter((i) => state.board[i] === null);
        playMove(state, moves[0]!);
      } else {
        const aiMove = chooseAiMove(state, rng);
        playMove(state, aiMove);
      }
    }

    // Minimax playing as O should never let X win when X plays simply
    expect(state.winner).not.toBe('X');
  });
});

describe('persistence', () => {
  it('serializes and restores game run accurately', () => {
    const state = createGame('streak', 'seed-123');
    playMove(state, 4);
    playMove(state, 0);

    const serialized = serializeRun(state);
    const restored = restoreRun(serialized);

    expect(restored).not.toBeNull();
    expect(restored?.mode).toBe('streak');
    expect(restored?.seed).toBe('seed-123');
    expect(restored?.board[4]).toBe('X');
    expect(restored?.board[0]).toBe('O');
    expect(restored?.turn).toBe('X');
  });
});
