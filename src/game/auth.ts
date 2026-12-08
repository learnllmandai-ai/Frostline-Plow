import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of OAUTH_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'select_account' });

// Cache the OAuth access token strictly in memory (never in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export interface DriverProfile {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
}

export function toDriverProfile(user: User): DriverProfile {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Alpine Driver',
    email: user.email,
    photoURL: user.photoURL,
  };
}

export function initAuth(
  onUserChange: (profile: DriverProfile | null) => void,
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      onUserChange(toDriverProfile(user));
    } else {
      cachedAccessToken = null;
      onUserChange(null);
    }
  });
}

export async function googleSignIn(): Promise<{
  profile: DriverProfile;
  accessToken: string | null;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedAccessToken = credential?.accessToken ?? null;
    return {
      profile: toDriverProfile(result.user),
      accessToken: cachedAccessToken,
    };
  } finally {
    isSigningIn = false;
  }
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export function isAuthFlowBusy(): boolean {
  return isSigningIn;
}

export async function logout(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}
