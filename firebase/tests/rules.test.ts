import { readFileSync } from 'node:fs'; // eslint-disable-line
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  increment,
} from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-halo',
    firestore: {
      rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'),
      host: '127.0.0.1',
      port: 8089,
    },
  });
});

afterAll(async () => env.cleanup());
beforeEach(async () => env.clearFirestore());

const google = { firebase: { sign_in_provider: 'google.com' as const } };
const player = (uid: string) => env.authenticatedContext(uid, google).firestore();
const anonymous = () =>
  env
    .authenticatedContext('anon', { firebase: { sign_in_provider: 'anonymous' as const } })
    .firestore();
const guest = () => env.unauthenticatedContext().firestore();

const entry = (score: number, over: Record<string, unknown> = {}) => ({
  nickname: 'Ann',
  avatar: 'av-05',
  score,
  value: score,
  updatedAt: serverTimestamp(),
  ...over,
});
const central = (xp: number, runs = 1, over: Record<string, unknown> = {}) => ({
  nickname: 'Ann',
  avatar: 'av-05',
  xp,
  runs,
  updatedAt: serverTimestamp(),
  ...over,
});
const coins = (earned: number, spent: number, over: Record<string, unknown> = {}) => ({
  coins: { earned, spent },
  updatedAt: serverTimestamp(),
  ...over,
});

/** Seed a document with an old timestamp so the rate limit does not get in the way. */
async function seed(path: string, data: Record<string, unknown>): Promise<void> {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), path), {
      ...data,
      updatedAt: Timestamp.fromMillis(Date.now() - 60_000),
    });
  });
}

describe('who may use the database', () => {
  it('closes everything to guests and anonymous sessions', async () => {
    await assertFails(setDoc(doc(guest(), 'boards/tetris__marathon/entries/u1'), entry(10)));
    await assertFails(getDoc(doc(guest(), 'central/u1')));
    await assertFails(setDoc(doc(anonymous(), 'boards/tetris__marathon/entries/anon'), entry(10)));
    await assertFails(getDoc(doc(anonymous(), 'central/anon')));
  });

  it('denies every path the app does not use', async () => {
    await assertFails(setDoc(doc(player('u1'), 'secrets/x'), { a: 1 }));
    await assertFails(getDoc(doc(player('u1'), 'secrets/x')));
    await assertFails(setDoc(doc(player('u1'), 'users/u1/extra/x'), { a: 1 }));
  });
});

describe('leaderboard entries', () => {
  const path = (uid = 'u1') => `boards/tetris__marathon/entries/${uid}`;

  it('a player can create their own entry', async () => {
    await assertSucceeds(setDoc(doc(player('u1'), path()), entry(100)));
  });

  it("nobody can write another player's entry", async () => {
    await assertFails(setDoc(doc(player('u2'), path('u1')), entry(100)));
  });

  it('accepts a better score and refuses a worse or equal one', async () => {
    await seed(path(), { nickname: 'Ann', avatar: 'av-05', score: 100, value: 100 });
    await assertSucceeds(setDoc(doc(player('u1'), path()), entry(150)));
    await seed(path(), { nickname: 'Ann', avatar: 'av-05', score: 100, value: 100 });
    await assertFails(setDoc(doc(player('u1'), path()), entry(90)));
    await assertFails(setDoc(doc(player('u1'), path()), entry(100)));
  });

  it('lower-is-better scores are stored negated and must still improve', async () => {
    await seed(path(), { nickname: 'Ann', avatar: 'av-05', score: 90000, value: -90000 });
    await assertSucceeds(setDoc(doc(player('u1'), path()), entry(80000, { value: -80000 })));
    await seed(path(), { nickname: 'Ann', avatar: 'av-05', score: 90000, value: -90000 });
    await assertFails(setDoc(doc(player('u1'), path()), entry(95000, { value: -95000 })));
  });

  it('refuses a value that does not match the score', async () => {
    await assertFails(setDoc(doc(player('u1'), path()), entry(10, { value: 9999 })));
  });

  it('refuses extra fields, wrong types, bad text and out-of-range numbers', async () => {
    await assertFails(setDoc(doc(player('u1'), path()), entry(10, { admin: true })));
    await assertFails(setDoc(doc(player('u1'), path()), entry(10, { score: '10' })));
    await assertFails(setDoc(doc(player('u1'), path()), entry(10, { nickname: '' })));
    await assertFails(setDoc(doc(player('u1'), path()), entry(10, { nickname: 'x'.repeat(21) })));
    await assertFails(setDoc(doc(player('u1'), path()), entry(10, { nickname: '<script>' })));
    await assertFails(setDoc(doc(player('u1'), path()), entry(10, { avatar: 'has space' })));
    await assertFails(
      setDoc(doc(player('u1'), path()), entry(2_000_000_000, { value: 2_000_000_000 })),
    );
    await assertFails(
      setDoc(doc(player('u1'), path()), entry(10, { updatedAt: Timestamp.fromMillis(1) })),
    );
  });

  it('refuses malformed board names', async () => {
    await assertFails(setDoc(doc(player('u1'), 'boards/Bad Board/entries/u1'), entry(10)));
    await assertFails(setDoc(doc(player('u1'), 'boards/tetris/entries/u1'), entry(10)));
  });

  it('rate limits writes to one entry', async () => {
    await assertSucceeds(setDoc(doc(player('u1'), path()), entry(100)));
    await assertFails(setDoc(doc(player('u1'), path()), entry(200)));
  });

  it('signed-in players can read single entries and bounded lists, not unbounded ones', async () => {
    await seed(path('u2'), { nickname: 'Bob', avatar: 'av-01', score: 5, value: 5 });
    const db = player('u1');
    await assertSucceeds(getDoc(doc(db, path('u2'))));
    await assertSucceeds(
      getDocs(query(collection(db, 'boards/tetris__marathon/entries'), limit(30))),
    );
    await assertFails(
      getDocs(query(collection(db, 'boards/tetris__marathon/entries'), limit(500))),
    );
    await assertFails(getDocs(collection(db, 'boards/tetris__marathon/entries')));
  });

  it("a player can delete their own entry but not someone else's", async () => {
    await seed(path('u1'), { nickname: 'Ann', avatar: 'av-05', score: 5, value: 5 });
    await assertFails(deleteDoc(doc(player('u2'), path('u1'))));
    await assertSucceeds(deleteDoc(doc(player('u1'), path('u1'))));
  });
});

describe('central board', () => {
  it('creates, then only grows, within bounded steps', async () => {
    await assertSucceeds(setDoc(doc(player('u1'), 'central/u1'), central(500)));
    await seed('central/u1', { nickname: 'Ann', avatar: 'av-05', xp: 500, runs: 5 });
    await assertSucceeds(setDoc(doc(player('u1'), 'central/u1'), central(900, 9)));
    await seed('central/u1', { nickname: 'Ann', avatar: 'av-05', xp: 500, runs: 5 });
    await assertFails(setDoc(doc(player('u1'), 'central/u1'), central(400, 5)));
    await assertFails(setDoc(doc(player('u1'), 'central/u1'), central(500, 4)));
    await assertFails(setDoc(doc(player('u1'), 'central/u1'), central(500 + 200_000, 5)));
    await assertFails(setDoc(doc(player('u1'), 'central/u1'), central(600, 5 + 5000)));
  });

  it('is private to its owner for writes and readable by signed-in players only', async () => {
    await assertFails(setDoc(doc(player('u2'), 'central/u1'), central(10)));
    await seed('central/u1', { nickname: 'Ann', avatar: 'av-05', xp: 500, runs: 5 });
    await assertSucceeds(getDoc(doc(player('u2'), 'central/u1')));
    await assertFails(getDoc(doc(guest(), 'central/u1')));
    await assertFails(getDocs(collection(player('u2'), 'central')));
    await assertSucceeds(getDocs(query(collection(player('u2'), 'central'), limit(50))));
  });
});

describe('coin totals', () => {
  it('only the owner can read or write their coins', async () => {
    await assertSucceeds(setDoc(doc(player('u1'), 'users/u1'), coins(300, 120)));
    await assertSucceeds(getDoc(doc(player('u1'), 'users/u1')));
    await assertFails(getDoc(doc(player('u2'), 'users/u1')));
    await assertFails(setDoc(doc(player('u2'), 'users/u1'), coins(300, 0)));
    await assertFails(getDocs(collection(player('u1'), 'users')));
  });

  it('refuses spending more than was earned, negatives and huge first deposits', async () => {
    await assertFails(setDoc(doc(player('u1'), 'users/u1'), coins(100, 200)));
    await assertFails(setDoc(doc(player('u1'), 'users/u1'), coins(-5, 0)));
    await assertFails(setDoc(doc(player('u1'), 'users/u1'), coins(50_000, 0)));
    await assertFails(setDoc(doc(player('u1'), 'users/u1'), coins(10, 0, { bonus: 1 })));
  });

  it('totals only grow, by a bounded amount per write', async () => {
    await seed('users/u1', { coins: { earned: 1000, spent: 400 } });
    await assertSucceeds(setDoc(doc(player('u1'), 'users/u1'), coins(1500, 600)));
    await seed('users/u1', { coins: { earned: 1000, spent: 400 } });
    await assertFails(setDoc(doc(player('u1'), 'users/u1'), coins(900, 400)));
    await assertFails(setDoc(doc(player('u1'), 'users/u1'), coins(1000, 300)));
    await assertFails(setDoc(doc(player('u1'), 'users/u1'), coins(1000 + 30_000, 400)));
  });

  it('accepts the increment() form the app uses', async () => {
    await seed('users/u1', { coins: { earned: 1000, spent: 400 } });
    await assertSucceeds(
      updateDoc(doc(player('u1'), 'users/u1'), {
        'coins.earned': increment(200),
        'coins.spent': increment(50),
        updatedAt: serverTimestamp(),
      }),
    );
  });

  it('a player can delete their own coin record', async () => {
    await seed('users/u1', { coins: { earned: 10, spent: 0 } });
    await assertFails(deleteDoc(doc(player('u2'), 'users/u1')));
    await assertSucceeds(deleteDoc(doc(player('u1'), 'users/u1')));
  });
});
