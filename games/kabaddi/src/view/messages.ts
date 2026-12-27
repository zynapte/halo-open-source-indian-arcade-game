import type { GameState, RaidLog } from '../logic/types';

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Banner text for a finished raid, from your point of view. */
export function describe(log: RaidLog): { title: string; detail: string } {
  const mine = log.role === 'raid';
  const bonus = log.allOut ? ' + all out bonus' : '';
  if (log.result === 'escaped') {
    const pts = plural(mine ? log.gained.you : log.gained.cpu, 'point');
    return mine
      ? { title: 'Raid success', detail: `${plural(log.touches, 'defender')} out, ${pts}${bonus}` }
      : {
          title: 'They got away',
          detail: `${plural(log.touches, 'of yours')} out, CPU +${log.gained.cpu}${bonus}`,
        };
  }
  if (log.result === 'safe')
    return {
      title: 'Empty raid',
      detail: mine ? 'Back safe with no touch' : 'The CPU raider went home empty',
    };
  const how = log.result === 'timeout' ? 'Out of breath' : mine ? 'You were tackled' : 'Tackle';
  const tackler = mine ? log.gained.cpu : log.gained.you;
  return { title: how, detail: `Defence +${tackler}${bonus}` };
}

/** One-line coaching under the court. */
export function hintFor(state: GameState): string {
  if (state.phase !== 'raid') return '';
  if (state.role === 'defend')
    return state.entered
      ? 'Tap a defender to dive: two together trap him'
      : 'Wait for the raider, then tap a defender to dive';
  if (!state.entered) return 'Drag to steer. Cross the midline';
  return state.touches > 0 ? 'Run back across the line' : 'Get close to a defender to touch him';
}
