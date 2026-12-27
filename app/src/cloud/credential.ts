import type { AuthCredential } from 'firebase/auth';
import type { Firebase } from './firebase';
import type { NativeCredential, Provider } from './native-auth';

/** Turn what the phone's sign-in sheet returned into a Firebase credential. */
export function firebaseCredential(
  fb: Firebase,
  provider: Provider,
  { idToken, rawNonce }: NativeCredential,
): AuthCredential {
  return provider === 'google'
    ? fb.authApi.GoogleAuthProvider.credential(idToken)
    : new fb.authApi.OAuthProvider('apple.com').credential({ idToken, rawNonce });
}
