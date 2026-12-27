import { manifest as game2048 } from '@games/2048/manifest';
import { manifest as memory } from '@games/memory/manifest';
import { manifest as snake } from '@games/snake/manifest';
import { manifest as bounce } from '@games/bounce/manifest';
import { manifest as brickBreaker } from '@games/brick-breaker/manifest';
import { manifest as chainReaction } from '@games/chain-reaction/manifest';
import { manifest as chainBattle } from '@games/chain-battle/manifest';
import { manifest as letterLock } from '@games/letter-lock/manifest';
import { manifest as ankfall } from '@games/ankfall/manifest';
import { manifest as primeNinja } from '@games/prime-ninja/manifest';
import { manifest as primePop } from '@games/prime-pop/manifest';
import { manifest as quickMin } from '@games/quick-min/manifest';
import { manifest as sandbox } from '@games/sandbox/manifest';
import { manifest as eentfall } from '@games/eentfall/manifest';
import { manifest as wordDrop } from '@games/word-drop/manifest';
import { manifest as stackRhythm } from '@games/stack-rhythm/manifest';
import { manifest as hangman } from '@games/hangman/manifest';
import { manifest as bookCricket } from '@games/book-cricket/manifest';
import { manifest as kancha } from '@games/kancha/manifest';
import { manifest as carrom } from '@games/carrom/manifest';
import { manifest as gilliDanda } from '@games/gilli-danda/manifest';
import { manifest as kabaddi } from '@games/kabaddi/manifest';
import { manifest as snakeLadder } from '@games/snake-ladder/manifest';
import { manifest as rangHop } from '@games/rang-hop/manifest';
import { manifest as sweetSwap } from '@games/sweet-swap/manifest';
import { manifest as sumfit } from '@games/sumfit/manifest';
import { manifest as opsmith } from '@games/opsmith/manifest';
import { manifest as hisaabGrid } from '@games/hisaab-grid/manifest';
import { manifest as ticTacToe } from '@games/tic-tac-toe/manifest';
import { manifest as waterSort } from '@games/water-sort/manifest';
import { manifest as arrowEscape } from '@games/arrow-escape/manifest';
import { manifest as sumShover } from '@games/sum-shover/manifest';
import { manifest as oinkfall } from '@games/oinkfall/manifest';
import { manifest as nukkadNawab } from '@games/nukkad-nawab/manifest';
import { manifest as tijoriTycoon } from '@games/tijori-tycoon/manifest';
import { comingSoon } from './coming-soon';
import type { GameManifest, GameModule } from '@halo/game-sdk';

export interface RegistryEntry {
  manifest: GameManifest;
  load: () => Promise<GameModule>;
}

export const registry: RegistryEntry[] = [
  { manifest: memory, load: () => import('@games/memory') },
  { manifest: snake, load: () => import('@games/snake') },
  { manifest: bounce, load: () => import('@games/bounce') },
  { manifest: brickBreaker, load: () => import('@games/brick-breaker') },
  { manifest: primeNinja, load: () => import('@games/prime-ninja') },
  { manifest: sweetSwap, load: () => import('@games/sweet-swap') },
  { manifest: sumfit, load: () => import('@games/sumfit') },
  { manifest: opsmith, load: () => import('@games/opsmith') },
  { manifest: hisaabGrid, load: () => import('@games/hisaab-grid') },
  { manifest: rangHop, load: () => import('@games/rang-hop') },
  { manifest: chainBattle, load: () => import('@games/chain-battle') },
  { manifest: letterLock, load: () => import('@games/letter-lock') },
  { manifest: kabaddi, load: () => import('@games/kabaddi') },
  { manifest: eentfall, load: () => import('@games/eentfall') },
  { manifest: kancha, load: () => import('@games/kancha') },
  { manifest: carrom, load: () => import('@games/carrom') },
  { manifest: chainReaction, load: () => import('@games/chain-reaction') },
  { manifest: stackRhythm, load: () => import('@games/stack-rhythm') },
  { manifest: gilliDanda, load: () => import('@games/gilli-danda') },
  { manifest: game2048, load: () => import('@games/2048') },
  { manifest: bookCricket, load: () => import('@games/book-cricket') },
  { manifest: quickMin, load: () => import('@games/quick-min') },
  { manifest: snakeLadder, load: () => import('@games/snake-ladder') },
  { manifest: wordDrop, load: () => import('@games/word-drop') },
  { manifest: ankfall, load: () => import('@games/ankfall') },
  { manifest: hangman, load: () => import('@games/hangman') },
  { manifest: ticTacToe, load: () => import('@games/tic-tac-toe') },
  { manifest: waterSort, load: () => import('@games/water-sort') },
  { manifest: arrowEscape, load: () => import('@games/arrow-escape') },
  { manifest: sumShover, load: () => import('@games/sum-shover') },
  { manifest: oinkfall, load: () => import('@games/oinkfall') },
  { manifest: nukkadNawab, load: () => import('@games/nukkad-nawab') },
  { manifest: tijoriTycoon, load: () => import('@games/tijori-tycoon') },
  { manifest: primePop, load: () => import('@games/prime-pop') },
  { manifest: sandbox, load: () => import('@games/sandbox') },
  ...comingSoon,
];
