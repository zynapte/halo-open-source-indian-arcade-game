/**
 * Google and Apple sign-in happen in the phone's own sign-in UI (never inside the web view, where Google refuses
 * to sign in). The native app puts a bridge on the page; this wraps it.
 *
 *   window.HaloAuth.providers()           -> JSON array such as ["google"] or ["apple"]
 *   window.HaloAuth.signIn(provider, id)  -> later calls window.__haloAuth.done(id, json)
 *   json is { "idToken": "...", "rawNonce": "...", "authorizationCode": "..." } on success or { "error": "..." }
 */
export type Provider = 'google' | 'apple';

export interface NativeCredential {
  idToken: string;
  rawNonce?: string;
  /** Apple only: one-time code that lets Firebase revoke Apple's token when the account is deleted. */
  authorizationCode?: string;
}

interface NativeAuth {
  providers(): string;
  signIn(provider: string, requestId: string): void;
}

declare global {
  interface Window {
    HaloAuth?: NativeAuth;
    __haloAuth?: { done(requestId: string, json: string): void };
  }
}

const NO_ANSWER_MS = 120_000;
const pending = new Map<string, (json: string) => void>();
let counter = 0;

if (typeof window !== 'undefined') {
  window.__haloAuth = { done: (id, json) => pending.get(id)?.(json) };
}

/** The sign-in methods this phone can offer. Empty in a browser or without native support. */
export function nativeProviders(): Provider[] {
  if (typeof window === 'undefined' || !window.HaloAuth) return [];
  try {
    const list = JSON.parse(window.HaloAuth.providers()) as unknown;
    return Array.isArray(list)
      ? list.filter((p): p is Provider => p === 'google' || p === 'apple')
      : [];
  } catch {
    return [];
  }
}

/** Ask the phone to sign in; rejects when the person cancels or something fails. */
export function requestCredential(provider: Provider): Promise<NativeCredential> {
  return new Promise((resolve, reject) => {
    const native = window.HaloAuth;
    if (!native) return reject(new Error('unavailable'));
    counter += 1;
    const id = `auth-${counter}`;
    const timer = setTimeout(() => finish('{"error":"timeout"}'), NO_ANSWER_MS);
    const finish = (json: string): void => {
      clearTimeout(timer);
      pending.delete(id);
      try {
        const out = JSON.parse(json) as NativeCredential & { error?: string };
        if (out.idToken)
          resolve({
            idToken: out.idToken,
            rawNonce: out.rawNonce,
            authorizationCode: out.authorizationCode || undefined,
          });
        else reject(new Error(out.error ?? 'failed'));
      } catch {
        reject(new Error('failed'));
      }
    };
    pending.set(id, finish);
    native.signIn(provider, id);
  });
}
