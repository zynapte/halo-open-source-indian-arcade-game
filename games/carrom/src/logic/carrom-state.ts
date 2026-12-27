import { aiWinBonus } from '@halo/game-utils';
import { AI_CONFIGS, CONFIG, type AIDifficulty, type BoardSide } from '../config';
import {
  createStartingPieces,
  createStriker,
  resetStriker,
  returnPieceToCenter,
} from './board-setup';
import type { CarromPiece, PocketEvent } from './physics';

export type GameMode = 'ai-easy' | 'ai-medium' | 'ai-hard' | 'pass2' | 'pass4' | 'solo';
export type GamePhase = 'aim' | 'shooting' | 'game-over';
export type Team = 1 | 2;
export type CoinColor = 'white' | 'black';

export interface PlayerState {
  id: 1 | 2 | 3 | 4;
  name: string;
  team: Team;
  side: BoardSide;
  isAI: boolean;
}

export interface GameState {
  mode: GameMode;
  aiDifficulty: AIDifficulty;
  phase: GamePhase;
  activePlayer: 1 | 2 | 3 | 4;
  players: PlayerState[];
  pieces: CarromPiece[];
  striker: CarromPiece;
  /** Coins of each team's colour that are in a pocket. */
  teamPocketed: Record<Team, number>;
  queenHolder: Team | null;
  /** The team that pocketed the queen and still has to cover it with one of its own coins. */
  queenPendingTeam: Team | null;
  shots: number;
  winner: Team | null;
  /** What happened on the last shot, shown briefly on screen. */
  notice: string;
}

/** Team 1 plays the white coins, team 2 the black coins. */
export const teamColor = (team: Team): CoinColor => (team === 1 ? 'white' : 'black');
export const colorName = (team: Team): string => (team === 1 ? 'WHITE' : 'BLACK');

export const getPlayer = (state: GameState, id: 1 | 2 | 3 | 4): PlayerState =>
  state.players.find((p) => p.id === id) ?? state.players[0]!;

export const teamScore = (state: GameState, team: Team): number =>
  state.teamPocketed[team] + (state.queenHolder === team ? CONFIG.queenValue : 0);

const MODES: Record<string, GameMode> = {
  'ai-easy': 'ai-easy',
  'ai-medium': 'ai-medium',
  'ai-hard': 'ai-hard',
  pass2: 'pass2',
  'pass-and-play': 'pass2',
  pass4: 'pass4',
  solo: 'solo',
};

const DIFFICULTY: Partial<Record<GameMode, AIDifficulty>> = {
  'ai-easy': 'easy',
  'ai-medium': 'medium',
  'ai-hard': 'hard',
};

function seats(mode: GameMode, diff: AIDifficulty): PlayerState[] {
  const p = (id: 1 | 2 | 3 | 4, team: Team, side: BoardSide, name: string): PlayerState => ({
    id,
    team,
    side,
    name,
    isAI: false,
  });
  if (mode === 'pass4') {
    return [
      p(1, 1, 'south', 'P1'),
      p(2, 2, 'west', 'P2'),
      p(3, 1, 'north', 'P3'),
      p(4, 2, 'east', 'P4'),
    ];
  }
  if (mode === 'solo') return [p(1, 1, 'south', 'You')];
  const bot = DIFFICULTY[mode] !== undefined;
  const other = p(2, 2, 'north', bot ? `Bot ${AI_CONFIGS[diff].name}` : 'P2');
  return [p(1, 1, 'south', bot ? 'You' : 'P1'), { ...other, isAI: bot }];
}

export function createInitialState(modeId: string): GameState {
  const mode = MODES[modeId] ?? 'ai-medium';
  const aiDifficulty = DIFFICULTY[mode] ?? 'medium';
  const players = seats(mode, aiDifficulty);
  return {
    mode,
    aiDifficulty,
    phase: 'aim',
    activePlayer: 1,
    players,
    pieces: createStartingPieces(),
    striker: createStriker('south'),
    teamPocketed: { 1: 0, 2: 0 },
    queenHolder: null,
    queenPendingTeam: null,
    shots: 0,
    winner: null,
    notice: '',
  };
}

interface ShotResult {
  own: number;
  queen: boolean;
  striker: boolean;
}

function credit(
  state: GameState,
  active: PlayerState,
  pockets: readonly PocketEvent[],
): ShotResult {
  const result: ShotResult = { own: 0, queen: false, striker: false };
  for (const { piece } of pockets) {
    if (piece.kind === 'striker') result.striker = true;
    else if (piece.kind === 'queen') result.queen = true;
    else {
      const team: Team = piece.kind === 'white' ? 1 : 2;
      state.teamPocketed[team] += 1;
      if (state.mode === 'solo' || team === active.team) result.own += 1;
    }
  }
  return result;
}

function takeBackCoin(state: GameState, team: Team): boolean {
  const coin = state.pieces.find((p) => p.kind === teamColor(team) && p.pocketed);
  if (!coin) return false;
  state.teamPocketed[team] -= 1;
  returnPieceToCenter(coin, state.pieces);
  return true;
}

function returnQueen(state: GameState): void {
  const queen = state.pieces.find((p) => p.kind === 'queen');
  if (queen?.pocketed) returnPieceToCenter(queen, state.pieces);
  state.queenPendingTeam = null;
}

/** Returns true when the shooter keeps the turn because the queen still has to be covered. */
function settleQueen(state: GameState, team: Team, shot: ShotResult): boolean {
  if (state.mode === 'solo') return false;
  if (shot.queen && shot.own > 0) {
    state.queenHolder = team;
    state.notice = 'Queen covered!';
  } else if (shot.queen) {
    state.queenPendingTeam = team;
    state.notice = `Queen down! Pocket a ${teamColor(team)} coin to cover it`;
    return true;
  } else if (state.queenPendingTeam === team) {
    if (shot.own > 0) {
      state.queenHolder = team;
      state.notice = 'Queen covered!';
    } else {
      returnQueen(state);
      state.notice = 'Queen not covered, back to the centre';
    }
  }
  if (state.queenHolder === team) state.queenPendingTeam = null;
  return false;
}

function foul(state: GameState, team: Team): void {
  takeBackCoin(state, team);
  if (state.queenPendingTeam === team) returnQueen(state);
  state.notice = 'Foul! Striker pocketed, a coin goes back';
}

/** True when `team` has pocketed everything it needed and the game is over. */
function hasWon(state: GameState, team: Team): boolean {
  if (state.mode === 'solo') return state.pieces.every((p) => p.pocketed);
  if (state.teamPocketed[team] < CONFIG.piecesPerTeam) return false;
  const queenFree =
    state.queenHolder === null && !state.pieces.some((p) => p.kind === 'queen' && p.pocketed);
  if (!queenFree) return true;
  takeBackCoin(state, team);
  state.notice = 'Pocket the queen first! Last coin goes back';
  return false;
}

export function endTurn(state: GameState, pockets: readonly PocketEvent[]): void {
  const active = getPlayer(state, state.activePlayer);
  const shot = credit(state, active, pockets);
  state.shots += 1;
  state.notice = '';
  if (shot.striker) foul(state, active.team);
  const keepForQueen = shot.striker ? false : settleQueen(state, active.team, shot);
  if (hasWon(state, active.team)) {
    state.phase = 'game-over';
    state.winner = active.team;
    return;
  }
  advance(state, shot, keepForQueen);
}

/** Pass the turn unless the shooter earned another shot, then set the striker up for the next shooter. */
function advance(state: GameState, shot: ShotResult, keepForQueen: boolean): void {
  const scored = shot.own > 0 && !shot.striker;
  if (!(state.mode === 'solo' || keepForQueen || scored)) {
    state.activePlayer = ((state.activePlayer % state.players.length) + 1) as 1 | 2 | 3 | 4;
  }
  if (scored && !state.notice) state.notice = 'Nice! Shoot again';
  resetStriker(state.striker, getPlayer(state, state.activePlayer).side);
  state.phase = 'aim';
}

/** Final score handed to the app: coins, queen, and a bonus for winning. */
export function finalScore(state: GameState): number {
  const base = teamScore(state, 1) * 10;
  if (state.mode === 'solo') return base + Math.max(0, 200 - state.shots * 6);
  const bonus = aiWinBonus(100, DIFFICULTY[state.mode] ?? 'medium');
  return base + (state.winner === 1 ? bonus : 0);
}
