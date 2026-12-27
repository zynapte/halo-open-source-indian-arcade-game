import { createRng } from '@halo/game-utils';

const ADJECTIVES = [
  'Neon',
  'Pixel',
  'Turbo',
  'Cosmic',
  'Fuzzy',
  'Glitch',
  'Lucky',
  'Hyper',
  'Chill',
  'Zesty',
  'Sonic',
  'Mellow',
];

const NOUNS = [
  'Panda',
  'Comet',
  'Waffle',
  'Ninja',
  'Otter',
  'Rocket',
  'Mango',
  'Yeti',
  'Falcon',
  'Noodle',
  'Gecko',
  'Llama',
];

function compose(next: () => number): string {
  const adj = ADJECTIVES[Math.floor(next() * ADJECTIVES.length)]!;
  const noun = NOUNS[Math.floor(next() * NOUNS.length)]!;
  return `${adj}${noun}${Math.floor(next() * 90 + 10)}`;
}

export function generateNickname(): string {
  return compose(Math.random);
}

/**
 * The only name online boards ever show: fixed per account and built from the word lists, so nobody can publish
 * typed text or their real name to other players.
 */
export function nicknameFor(uid: string): string {
  const rng = createRng(`nickname:${uid}`);
  return compose(() => rng.next());
}

export function randomAvatarId(): string {
  const num = Math.floor(Math.random() * 12) + 1;
  return `av-${num.toString().padStart(2, '0')}`;
}
