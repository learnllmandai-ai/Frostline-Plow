import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  DriverProfile,
  handleFirestoreError,
  OperationType,
  OWNER_ADMIN_EMAIL,
} from './auth';

export type DifficultyFeel = 'Too Easy' | 'Balanced' | 'Challenging' | 'Intense';

export interface FeedbackSubmissionInput {
  rating: number;
  favoritePart: string;
  difficultyFeel: DifficultyFeel;
  message: string;
  driverName: string;
}

export interface FeedbackRecord {
  id: string;
  rating: number;
  favoritePart: string;
  difficultyFeel: DifficultyFeel;
  message: string;
  driverName: string;
  driverEmail?: string;
  isSignedIn: boolean;
  completedLevel: number;
  createdAtMs: number;
}

function makeFeedbackId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `fb_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function isOwnerDriver(driver: DriverProfile | null): boolean {
  return Boolean(
    driver &&
      driver.emailVerified &&
      driver.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase(),
  );
}

export async function submitLevel25Feedback(
  input: FeedbackSubmissionInput,
): Promise<string> {
  const rating = Math.max(1, Math.min(5, Math.round(input.rating)));
  const favoritePart = input.favoritePart.trim().slice(0, 60) || '25-Level Campaign';
  const message = input.message.trim().slice(0, 800);
  if (!message) {
    throw new Error('Please write a short feedback message before sending.');
  }

  const currentUser = auth.currentUser;
  const isSignedIn = Boolean(currentUser && currentUser.emailVerified);
  const driverName = (
    input.driverName.trim() ||
    currentUser?.displayName ||
    'Guest Vice Cab Driver'
  ).slice(0, 60);

  const feedbackId = makeFeedbackId();
  const payload: Record<string, unknown> = {
    rating,
    favoritePart,
    difficultyFeel: input.difficultyFeel,
    message,
    driverName,
    isSignedIn,
    completedLevel: 25,
    createdAt: serverTimestamp(),
  };

  if (isSignedIn && currentUser) {
    payload.driverUid = currentUser.uid.slice(0, 128);
    if (currentUser.email) {
      payload.driverEmail = currentUser.email.slice(0, 120);
    }
  }

  const colPath = 'feedback';
  try {
    await setDoc(doc(db, colPath, feedbackId), payload);
    return feedbackId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colPath}/${feedbackId}`);
  }
}

export async function fetchOwnerFeedback(): Promise<FeedbackRecord[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || user.email !== OWNER_ADMIN_EMAIL) {
    return [];
  }

  const colPath = 'feedback';
  try {
    const q = query(
      collection(db, colPath),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
      return {
        id: d.id,
        rating: typeof data.rating === 'number' ? data.rating : 5,
        favoritePart: String(data.favoritePart ?? ''),
        difficultyFeel: (data.difficultyFeel as DifficultyFeel) || 'Balanced',
        message: String(data.message ?? ''),
        driverName: String(data.driverName ?? 'Driver'),
        driverEmail: typeof data.driverEmail === 'string' ? data.driverEmail : undefined,
        isSignedIn: Boolean(data.isSignedIn),
        completedLevel: Number(data.completedLevel ?? 25),
        createdAtMs: ts,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}
