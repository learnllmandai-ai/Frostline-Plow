import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  inMemoryPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
];

export const OWNER_ADMIN_EMAIL = 'learnllmandai@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Enforce in-memory-only persistence so sessions never remain signed in across app launches
const persistenceReady = setPersistence(auth, inMemoryPersistence).catch((err) => {
  console.warn('Unable to switch auth persistence to memory:', err);
});

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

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
  emailVerified: boolean;
  photoURL: string | null;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function toDriverProfile(user: User): DriverProfile {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Alpine Driver',
    email: user.email,
    emailVerified: user.emailVerified,
    photoURL: user.photoURL,
  };
}

export function initAuth(
  onUserChange: (profile: DriverProfile | null) => void,
): () => void {
  let disposed = false;
  let unsubAuth: (() => void) | null = null;

  // Always start every app open in the normal signed-out position
  void persistenceReady
    .then(() => auth.signOut().catch(() => undefined))
    .then(() => {
      if (disposed) return;
      cachedAccessToken = null;
      onUserChange(null);
      unsubAuth = onAuthStateChanged(auth, (user: User | null) => {
        if (disposed) return;
        if (user) {
          onUserChange(toDriverProfile(user));
        } else {
          cachedAccessToken = null;
          onUserChange(null);
        }
      });
    });

  // Automatically sign out when closing or leaving the web application
  const handleAutoSignOut = () => {
    cachedAccessToken = null;
    if (auth.currentUser) {
      void auth.signOut().catch(() => undefined);
    }
  };
  window.addEventListener('pagehide', handleAutoSignOut);
  window.addEventListener('beforeunload', handleAutoSignOut);

  return () => {
    disposed = true;
    window.removeEventListener('pagehide', handleAutoSignOut);
    window.removeEventListener('beforeunload', handleAutoSignOut);
    unsubAuth?.();
  };
}

export async function googleSignIn(): Promise<{
  profile: DriverProfile;
  accessToken: string | null;
}> {
  try {
    isSigningIn = true;
    await persistenceReady;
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
