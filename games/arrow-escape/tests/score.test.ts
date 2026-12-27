import { describe, expect, it } from 'vitest';
import { createSessionState } from '../src/game-snapshot';
import { applyReset, applyUndo, payEscape } from '../src/session-actions';

describe('arrow escape score and level', () => {
  it('takes points back on undo and reset', () => {
    const s = createSessionState('levels', 'x');
    payEscape(s, 1);
    payEscape(s, 2);
    s.board = { ...s.board, history: [s.board.arrows] };
    applyUndo(s);
    expect(s.score).toBe(60);
    applyReset(s);
    expect(s.score).toBe(0);
  });
});
