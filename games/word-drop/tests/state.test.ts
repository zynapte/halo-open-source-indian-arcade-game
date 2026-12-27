import { describe, it, expect } from 'vitest';
import { GameState } from '../src/logic/state';

describe('Word Drop - GameState', () => {
  const dummyRng = () => 0.5;

  it('initializes game state with an active piece', () => {
    const state = new GameState('marathon', dummyRng);
    expect(state.score).toBe(0);
    expect(state.activePiece).not.toBeNull();
    expect(state.gameOver).toBe(false);
  });

  it('moves active piece horizontally', () => {
    const state = new GameState('marathon', dummyRng);
    const startCol = state.activePiece!.col;
    state.move(1);
    expect(state.activePiece!.col).toBe(startCol + 1);
    state.move(-1);
    expect(state.activePiece!.col).toBe(startCol);
  });

  it('swaps active piece with hold slot', () => {
    const state = new GameState('marathon', dummyRng);
    const firstLetter = state.activePiece!.letter;
    const swapped = state.swapHold();
    expect(swapped).toBe(true);
    expect(state.holdLetter).toBe(firstLetter);
    expect(state.canHold).toBe(false);
  });

  it('serializes and restores state', () => {
    const state = new GameState('marathon', dummyRng);
    state.score = 500;
    state.wordsCleared = 2;
    state.bestWord = 'CAT';

    const saved = state.serialize();
    const restored = new GameState('marathon', dummyRng);
    restored.restore(saved);

    expect(restored.score).toBe(500);
    expect(restored.wordsCleared).toBe(2);
    expect(restored.bestWord).toBe('CAT');
  });
});
