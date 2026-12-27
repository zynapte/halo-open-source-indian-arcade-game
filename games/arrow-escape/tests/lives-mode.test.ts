import { livesFor } from '@halo/game-utils';
import { describe, expect, it } from 'vitest';
import { createSessionState, populateRoom, retrySessionAfterGameOver } from '../src/game-snapshot';
import { TIMING } from '../src/config';
import { attemptReport, roomStars } from '../src/room-rules';

describe('arrow-escape lives modes', () => {
  it('starts with the lives of the chosen mode', () => {
    const lives = (mode: 'relaxed' | 'standard' | 'hardcore'): number =>
      createSessionState('levels', 's', livesFor(mode, TIMING.maxLives)).board.lives;
    expect(lives('standard')).toBe(TIMING.maxLives);
    expect(lives('hardcore')).toBe(1);
    expect(lives('relaxed')).toBe(5);
  });

  it('keeps that many lives in every later room and after a retry', () => {
    const s = createSessionState('levels', 's', 1);
    populateRoom(s, 4);
    expect(s.board.maxLives).toBe(1);
    expect(s.board.lives).toBe(1);
    const retried = retrySessionAfterGameOver({ ...s, mode: 'blitz' });
    expect(retried.board.maxLives).toBe(1);
  });
});

describe('arrow-escape stars and attempts', () => {
  const board = (lives: number): ReturnType<typeof createSessionState>['board'] => ({
    ...createSessionState('levels', 's').board,
    lives,
  });
  it('gives 3 stars for a clean clear, 2 for one mistake, 1 for more', () => {
    expect(roomStars(board(3), 'standard', false)).toBe(3);
    expect(roomStars(board(2), 'standard', false)).toBe(2);
    expect(roomStars(board(1), 'standard', false)).toBe(1);
  });
  it('caps stars for hints and Relaxed', () => {
    expect(roomStars(board(3), 'standard', true)).toBe(2);
    expect(roomStars(board(3), 'relaxed', false)).toBe(1);
  });
  it('reports attempts only for campaign levels', () => {
    expect(attemptReport('levels', 7, false)).toEqual({ level: 7, cleared: false });
    expect(attemptReport('blitz', 7, false)).toEqual({});
  });
});
