import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { track, trackScreen } from '../src/telemetry/analytics';

describe('analytics', () => {
  const logEvent = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('window', { HaloFirebase: { available: () => true, logEvent } });
  });

  afterEach(() => {
    logEvent.mockReset();
    vi.unstubAllGlobals();
  });

  it('sends game_start with the game id so the most played games can be ranked', () => {
    track('game_start', { game_id: 'tetris', mode: 'marathon' });
    expect(logEvent).toHaveBeenCalledWith('game_start', '{"game_id":"tetris","mode":"marathon"}');
  });

  it('cleans event and parameter names to what Firebase accepts', () => {
    track('level-up now!', { 'my key': 1 });
    expect(logEvent).toHaveBeenCalledWith('level_up_now_', '{"my_key":1}');
    track('x'.repeat(60));
    expect(String(logEvent.mock.calls[1]?.[0])).toHaveLength(40);
  });

  it('reports screens as screen_view', () => {
    trackScreen('shop');
    expect(logEvent).toHaveBeenCalledWith(
      'screen_view',
      '{"screen_name":"shop","screen_class":"shop"}',
    );
  });

  it('does nothing when the app has no Firebase bridge', () => {
    vi.stubGlobal('window', {});
    expect(() => track('game_start', { game_id: 'x' })).not.toThrow();
    expect(logEvent).not.toHaveBeenCalled();
  });
});
