declare const __GAME_ID__: string;
declare const __GAME_MODE__: string;

declare module '@playable/game' {
  import type { GameModule } from '@halo/game-sdk';
  export const manifest: GameModule['manifest'];
  export const createGame: GameModule['createGame'];
}
