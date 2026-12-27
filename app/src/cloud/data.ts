import { nicknameFor } from '../boot/nickname';
import type { Firebase } from './firebase';
import {
  boardId,
  rankValue,
  scoreFromValue,
  type BoardEntry,
  type CentralEntry,
  type CoinTotals,
  type ScoreDirection,
} from './schema';

export interface Who {
  uid: string;
  nickname: string;
  avatar: string;
}

/** Write a score to its board. The security rules only accept it when it beats the player's saved one. */
export async function writeScore(
  fb: Firebase,
  who: Who,
  run: { gameId: string; mode: string; score: number; direction: ScoreDirection },
): Promise<void> {
  const { doc, setDoc, serverTimestamp } = fb.fs;
  const ref = doc(fb.db, 'boards', boardId(run.gameId, run.mode), 'entries', who.uid);
  await setDoc(ref, {
    nickname: who.nickname,
    avatar: who.avatar,
    score: run.score,
    value: rankValue(run.score, run.direction),
    updatedAt: serverTimestamp(),
  });
}

/** Write the player's total XP and runs to the central board (rules only let them grow). */
export async function writeCentral(
  fb: Firebase,
  who: Who,
  totals: { xp: number; runs: number },
): Promise<void> {
  const { doc, setDoc, serverTimestamp } = fb.fs;
  await setDoc(doc(fb.db, 'central', who.uid), {
    nickname: who.nickname,
    avatar: who.avatar,
    xp: totals.xp,
    runs: totals.runs,
    updatedAt: serverTimestamp(),
  });
}

/** One game's board, best first. */
export async function readBoard(
  fb: Firebase,
  query: { gameId: string; mode: string; direction: ScoreDirection; limit: number },
): Promise<BoardEntry[]> {
  const { collection, getDocs, limit, orderBy, query: q } = fb.fs;
  const entries = collection(fb.db, 'boards', boardId(query.gameId, query.mode), 'entries');
  const snap = await getDocs(q(entries, orderBy('value', 'desc'), limit(query.limit)));
  return snap.docs.map((d) => {
    const data = d.data() as { nickname: string; avatar: string; value: number };
    return {
      uid: d.id,
      // Never the stored text: older rows may hold a typed or real name.
      nickname: nicknameFor(d.id),
      avatar: data.avatar,
      score: scoreFromValue(data.value, query.direction),
    };
  });
}

/** The central board, most XP first. */
export async function readCentral(fb: Firebase, max: number): Promise<CentralEntry[]> {
  const { collection, getDocs, limit, orderBy, query: q } = fb.fs;
  const snap = await getDocs(q(collection(fb.db, 'central'), orderBy('xp', 'desc'), limit(max)));
  return snap.docs.map((d) => {
    const data = d.data() as { nickname: string; avatar: string; xp: number; runs: number };
    return {
      uid: d.id,
      // Never the stored text: older rows may hold a typed or real name.
      nickname: nicknameFor(d.id),
      avatar: data.avatar,
      xp: data.xp,
      runs: data.runs,
    };
  });
}

interface CoinDoc {
  coins?: { earned?: number; spent?: number };
}

/**
 * Add this device's coin changes to the account and read back the account totals. Both steps need a live
 * connection, so an offline device leaves its pending changes alone and tries again later.
 */
export async function exchangeCoins(
  fb: Firebase,
  uid: string,
  delta: { earn: number; spend: number },
): Promise<CoinTotals> {
  const { doc, getDocFromServer, increment, serverTimestamp, setDoc } = fb.fs;
  const ref = doc(fb.db, 'users', uid);
  await getDocFromServer(ref); // throws when offline: nothing is sent and the changes stay pending
  if (delta.earn > 0 || delta.spend > 0) {
    await setDoc(
      ref,
      {
        coins: { earned: increment(delta.earn), spent: increment(delta.spend) },
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  }
  const data = (await getDocFromServer(ref)).data() as CoinDoc | undefined;
  return { earned: data?.coins?.earned ?? 0, spent: data?.coins?.spent ?? 0 };
}
