import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { computeAIShot } from '../src/logic/ai';
import { createStartingPieces, createStriker, resetStriker } from '../src/logic/board-setup';
import { createInitialState, endTurn, finalScore, teamColor } from '../src/logic/carrom-state';
import { previewShot } from '../src/logic/aim';
import { computeAimEndpoint } from '../src/view/draw-aim';
import { computeLayout, sliderRatio, SLIDER_PAD } from '../src/view/layout';
import {
  getPockets,
  isBoardMoving,
  stepSimulation,
  type CarromPiece,
  type PocketEvent,
} from '../src/logic/physics';

const piece = (id: number, kind: CarromPiece['kind'], x: number, y: number): CarromPiece => ({
  id,
  kind,
  x,
  y,
  vx: 0,
  vy: 0,
  radius: kind === 'striker' ? CONFIG.strikerRadius : CONFIG.carromRadius,
  mass: kind === 'striker' ? CONFIG.strikerMass : CONFIG.carromMass,
  pocketed: false,
  sinkScale: 1,
});

function simulate(pieces: CarromPiece[]): PocketEvent[] {
  const events: PocketEvent[] = [];
  for (let i = 0; i < 60 * 25 && (i === 0 || isBoardMoving(pieces)); i += 1) {
    events.push(...stepSimulation(pieces, 1 / 60, getPockets()).pockets);
  }
  return events;
}

const pocketedEvent = (p: CarromPiece): PocketEvent => ({ piece: p, pocketIndex: 0 });

describe('board setup', () => {
  it('has one queen and nine coins of each colour', () => {
    const pieces = createStartingPieces();
    expect(pieces.filter((p) => p.kind === 'queen')).toHaveLength(1);
    expect(pieces.filter((p) => p.kind === 'white')).toHaveLength(9);
    expect(pieces.filter((p) => p.kind === 'black')).toHaveLength(9);
  });

  it('places the striker on each side baseline and clamps the slider', () => {
    const s = createStriker('south');
    expect(s.y).toBe(CONFIG.baselineY);
    resetStriker(s, 'south', 10);
    expect(s.x).toBe(CONFIG.baselineMinX);
    expect(createStriker('north').y).toBe(CONFIG.boardSize - CONFIG.baselineY);
    expect(createStriker('west').x).toBe(CONFIG.boardSize - CONFIG.baselineY);
    expect(createStriker('east').x).toBe(CONFIG.baselineY);
  });
});

describe('physics', () => {
  it('lets a full-power striker cross the whole board', () => {
    const s = piece(0, 'striker', 300, CONFIG.baselineY);
    s.vy = -CONFIG.maxSpeed;
    let farthest = s.y;
    for (let i = 0; i < 90; i += 1) {
      stepSimulation([s], 1 / 60, getPockets());
      farthest = Math.min(farthest, s.y);
    }
    expect(farthest).toBeLessThan(120);
  });

  it('a soft flick stops well short', () => {
    const s = piece(0, 'striker', 300, CONFIG.baselineY);
    s.vy = -250;
    simulate([s]);
    expect(s.y).toBeGreaterThan(300);
  });

  it('does not tunnel through a coin at full speed', () => {
    const s = piece(0, 'striker', 300, 480);
    const coin = piece(1, 'white', 300, 300);
    s.vy = -CONFIG.maxSpeed;
    simulate([s, coin]);
    expect(coin.y).toBeLessThan(300);
  });

  it('pockets a coin that rolls into a corner', () => {
    const coin = piece(1, 'black', 130, 130);
    coin.vx = -300;
    coin.vy = -300;
    const events = simulate([coin]);
    expect(events).toHaveLength(1);
    expect(coin.pocketed).toBe(true);
  });
});

describe('aim preview', () => {
  it('finds the first coin and the direction it will fly', () => {
    const s = piece(0, 'striker', 300, 486);
    const coin = piece(1, 'white', 300, 300);
    const out = previewShot(s, { x: 0, y: -1 }, [s, coin]);
    expect(out.target?.id).toBe(1);
    expect(out.push?.y).toBeLessThan(-0.9);
  });

  it('scales the aim line length with pulling force', () => {
    const striker = { x: 300, y: 486 };
    const dir = { x: 0, y: -1 };
    const collisionPoint = { x: 300, y: 300 }; // 186 units away

    const soft = computeAimEndpoint(striker, dir, collisionPoint, 15);
    const medium = computeAimEndpoint(striker, dir, collisionPoint, 35);
    const hard = computeAimEndpoint(striker, dir, collisionPoint, 100);

    // Soft pull stays well short of collision
    expect(soft.reached).toBe(false);
    expect(soft.end.y).toBeGreaterThan(collisionPoint.y);

    // Medium pull is longer than soft pull
    const softDist = Math.hypot(soft.end.x - striker.x, soft.end.y - striker.y);
    const medDist = Math.hypot(medium.end.x - striker.x, medium.end.y - striker.y);
    expect(medDist).toBeGreaterThan(softDist);

    // Hard pull reaches the coin and clamps at collisionPoint
    expect(hard.reached).toBe(true);
    expect(hard.end.y).toBe(collisionPoint.y);
  });
});

describe('bot', () => {
  const shoot = (pieces: CarromPiece[], side: 'south' | 'north', team: 'white' | 'black') => {
    const shot = computeAIShot(pieces, { side, team }, 'hard', () => 0.5);
    const striker = createStriker(side);
    resetStriker(striker, side, shot.sliderX);
    striker.vx = shot.vx;
    striker.vy = shot.vy;
    return { striker, events: simulate([...pieces, striker]) };
  };

  it.each(['easy', 'medium', 'hard'] as const)(
    'always plays a shot on the opening board (%s)',
    (level) => {
      const pieces = createStartingPieces();
      const shot = computeAIShot(pieces, { side: 'north', team: 'black' }, level);
      expect(Math.hypot(shot.vx, shot.vy)).toBeGreaterThan(300);
      expect(shot.vy).toBeGreaterThan(0);
    },
  );

  it('pockets an open coin from the south seat', () => {
    const coin = piece(1, 'white', 200, 250);
    const { events } = shoot([coin], 'south', 'white');
    expect(events.some((e) => e.piece.id === 1)).toBe(true);
  });

  it('pockets an open coin from the north seat', () => {
    const coin = piece(1, 'black', 380, 350);
    const { events } = shoot([coin], 'north', 'black');
    expect(events.some((e) => e.piece.id === 1)).toBe(true);
  });

  it('moves coins on the opening break', () => {
    const pieces = createStartingPieces();
    const before = pieces.map((p) => ({ x: p.x, y: p.y }));
    shoot(pieces, 'north', 'black');
    expect(pieces.some((p, i) => Math.hypot(p.x - before[i]!.x, p.y - before[i]!.y) > 1)).toBe(
      true,
    );
  });
});

describe('rules', () => {
  it('gives White to player 1 and Black to player 2 against the bot', () => {
    const state = createInitialState('ai-hard');
    expect(state.players.map((p) => [p.team, p.isAI])).toEqual([
      [1, false],
      [2, true],
    ]);
    expect(teamColor(1)).toBe('white');
    expect(teamColor(2)).toBe('black');
  });

  it('puts players 1 and 3 on White and 2 and 4 on Black in 4-player mode', () => {
    const state = createInitialState('pass4');
    expect(state.players.map((p) => p.team)).toEqual([1, 2, 1, 2]);
    expect(state.players.map((p) => p.side)).toEqual(['south', 'west', 'north', 'east']);
  });

  it('passes the turn when no own coin is pocketed', () => {
    const state = createInitialState('pass2');
    endTurn(state, []);
    expect(state.activePlayer).toBe(2);
  });

  it('keeps the turn and credits the team after pocketing an own coin', () => {
    const state = createInitialState('pass2');
    const coin = state.pieces.find((p) => p.kind === 'white')!;
    coin.pocketed = true;
    endTurn(state, [pocketedEvent(coin)]);
    expect(state.activePlayer).toBe(1);
    expect(state.teamPocketed[1]).toBe(1);
  });

  it('credits an opposing coin to its own team and passes the turn', () => {
    const state = createInitialState('pass2');
    const coin = state.pieces.find((p) => p.kind === 'black')!;
    coin.pocketed = true;
    endTurn(state, [pocketedEvent(coin)]);
    expect(state.teamPocketed[2]).toBe(1);
    expect(state.activePlayer).toBe(2);
  });

  it('returns a coin and passes the turn on a striker foul', () => {
    const state = createInitialState('pass2');
    const white = state.pieces.find((p) => p.kind === 'white')!;
    white.pocketed = true;
    endTurn(state, [pocketedEvent(white)]);
    endTurn(state, [pocketedEvent(state.striker)]);
    expect(state.teamPocketed[1]).toBe(0);
    expect(white.pocketed).toBe(false);
    expect(state.activePlayer).toBe(2);
  });

  it('asks for a cover after the queen, and puts it back when the cover fails', () => {
    const state = createInitialState('pass2');
    const queen = state.pieces.find((p) => p.kind === 'queen')!;
    queen.pocketed = true;
    endTurn(state, [pocketedEvent(queen)]);
    expect(state.queenPendingTeam).toBe(1);
    expect(state.activePlayer).toBe(1);
    endTurn(state, []);
    expect(state.queenPendingTeam).toBeNull();
    expect(queen.pocketed).toBe(false);
    expect(state.activePlayer).toBe(2);
  });

  it('covers the queen with an own coin on the next shot', () => {
    const state = createInitialState('pass2');
    const queen = state.pieces.find((p) => p.kind === 'queen')!;
    queen.pocketed = true;
    endTurn(state, [pocketedEvent(queen)]);
    const coin = state.pieces.find((p) => p.kind === 'white')!;
    coin.pocketed = true;
    endTurn(state, [pocketedEvent(coin)]);
    expect(state.queenHolder).toBe(1);
    expect(state.teamPocketed[1]).toBe(1);
  });

  it('ends the game when a team clears all its coins and holds the queen', () => {
    const state = createInitialState('pass2');
    const queen = state.pieces.find((p) => p.kind === 'queen')!;
    state.queenHolder = 1;
    queen.pocketed = true;
    const whites = state.pieces.filter((p) => p.kind === 'white');
    whites.forEach((p) => (p.pocketed = true));
    endTurn(state, whites.map(pocketedEvent));
    expect(state.phase).toBe('game-over');
    expect(state.winner).toBe(1);
    expect(finalScore(state)).toBeGreaterThan(100);
  });

  it('sends the last coin back if the queen has not been taken yet', () => {
    const state = createInitialState('pass2');
    const whites = state.pieces.filter((p) => p.kind === 'white');
    whites.forEach((p) => (p.pocketed = true));
    endTurn(state, whites.map(pocketedEvent));
    expect(state.phase).toBe('aim');
    expect(state.teamPocketed[1]).toBe(8);
  });
});

describe('full games', () => {
  function playTurns(mode: string, turns: number): ReturnType<typeof createInitialState> {
    const state = createInitialState(mode);
    for (let i = 0; i < turns && state.phase !== 'game-over'; i += 1) {
      const p = state.players.find((q) => q.id === state.activePlayer)!;
      const shot = computeAIShot(state.pieces, { side: p.side, team: teamColor(p.team) }, 'hard');
      resetStriker(state.striker, p.side, shot.sliderX);
      state.striker.vx = shot.vx;
      state.striker.vy = shot.vy;
      const events = simulate([...state.pieces, state.striker]);
      endTurn(state, events);
    }
    return state;
  }

  it('a bot-vs-bot game on two seats keeps making progress', () => {
    const state = playTurns('pass2', 60);
    expect(state.teamPocketed[1] + state.teamPocketed[2]).toBeGreaterThan(6);
  });

  it('works from all four seats', () => {
    const state = playTurns('pass4', 60);
    expect(state.teamPocketed[1] + state.teamPocketed[2]).toBeGreaterThan(6);
  });
});

describe('slider layout', () => {
  it('matches the length and position of the board baseline slider', () => {
    const view = { width: 400, height: 800, top: 0, bottom: 800, dpr: 1 };
    const layout = computeLayout(view);

    const baselineSpan = (CONFIG.baselineMaxX - CONFIG.baselineMinX) * layout.scale;
    const trackLength = layout.slider.w - SLIDER_PAD * 2;
    expect(trackLength).toBeCloseTo(baselineSpan);

    const trackLeft = layout.slider.x + SLIDER_PAD;
    const trackRight = layout.slider.x + layout.slider.w - SLIDER_PAD;
    const boardBaselineMinX = layout.board.x + CONFIG.baselineMinX * layout.scale;
    const boardBaselineMaxX = layout.board.x + CONFIG.baselineMaxX * layout.scale;

    expect(trackLeft).toBeCloseTo(boardBaselineMinX);
    expect(trackRight).toBeCloseTo(boardBaselineMaxX);
    expect(sliderRatio(layout.slider, boardBaselineMinX)).toBe(0);
    expect(sliderRatio(layout.slider, boardBaselineMaxX)).toBe(1);
    expect(sliderRatio(layout.slider, (boardBaselineMinX + boardBaselineMaxX) / 2)).toBeCloseTo(
      0.5,
    );
  });
});
