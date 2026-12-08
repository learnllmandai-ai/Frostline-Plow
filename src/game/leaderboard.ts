import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './auth';
import { PAINT_LIVERIES } from './persistence';
import {
  LeaderboardEntryRecord,
  LeaderboardRegion,
  LeaderboardScope,
  PaintLiveryId,
} from './types';

const VALID_PAINT_IDS = new Set<PaintLiveryId>(PAINT_LIVERIES.map((p) => p.id));
const VALID_REGIONS = new Set<LeaderboardRegion>(['NA', 'EU', 'APAC', 'LATAM', 'MEA']);

export function getBoardId(levelIndex: number, scope: LeaderboardScope): string {
  const safeLevel = Math.max(0, Math.min(24, Math.floor(levelIndex)));
  const safeScope: LeaderboardScope =
    scope === 'GLOBAL' || VALID_REGIONS.has(scope) ? scope : 'GLOBAL';
  return `${safeScope}_lv_${safeLevel}`;
}

export function formatClearTime(clearTimeMs: number): string {
  const clamped = Math.max(500, Math.round(clearTimeMs));
  const totalSec = clamped / 1000;
  if (totalSec < 60) {
    return `${totalSec.toFixed(2)}s`;
  }
  const mins = Math.floor(totalSec / 60);
  const remSec = (totalSec - mins * 60).toFixed(2).padStart(5, '0');
  return `${mins}:${remSec}`;
}

function makeGuestEntryId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `g_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

function sanitizePaintId(paintId: PaintLiveryId): PaintLiveryId {
  return VALID_PAINT_IDS.has(paintId) ? paintId : 'hearth-gold';
}

function sanitizeRegion(region: LeaderboardRegion): LeaderboardRegion {
  return VALID_REGIONS.has(region) ? region : 'NA';
}

function parseEntryDoc(
  id: string,
  data: Record<string, unknown>,
  fallbackLevelIndex: number,
): LeaderboardEntryRecord {
  const rawPaint = String(data.paintId ?? 'hearth-gold') as PaintLiveryId;
  const rawRegion = String(data.region ?? 'NA') as LeaderboardRegion;
  const ts =
    data.updatedAt instanceof Timestamp
      ? data.updatedAt.toMillis()
      : data.createdAt instanceof Timestamp
        ? data.createdAt.toMillis()
        : Date.now();

  return {
    id,
    levelIndex: typeof data.levelIndex === 'number' ? data.levelIndex : fallbackLevelIndex,
    levelName: String(data.levelName ?? `Level ${fallbackLevelIndex + 1}`),
    region: sanitizeRegion(rawRegion),
    driverName: String(data.driverName ?? 'Guest Driver'),
    driverUid: typeof data.driverUid === 'string' ? data.driverUid : undefined,
    isSignedIn: Boolean(data.isSignedIn),
    clearTimeMs: typeof data.clearTimeMs === 'number' ? data.clearTimeMs : 60000,
    shiftScore: typeof data.shiftScore === 'number' ? data.shiftScore : 0,
    clearedPct: typeof data.clearedPct === 'number' ? data.clearedPct : 100,
    stars: typeof data.stars === 'number' ? data.stars : 1,
    paintId: sanitizePaintId(rawPaint),
    updatedAtMs: ts,
  };
}

export async function fetchLevelLeaderboard(
  levelIndex: number,
  scope: LeaderboardScope,
): Promise<LeaderboardEntryRecord[]> {
  const boardId = getBoardId(levelIndex, scope);
  const colPath = `leaderboards/${boardId}/entries`;

  try {
    const q = query(
      collection(db, 'leaderboards', boardId, 'entries'),
      orderBy('clearTimeMs', 'asc'),
      limit(10),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      parseEntryDoc(d.id, d.data() as Record<string, unknown>, levelIndex),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export interface SubmitLeaderboardParams {
  stageIndex: number;
  stageName: string;
  region: LeaderboardRegion;
  driverName: string;
  clearTimeMs: number;
  shiftScore: number;
  clearedPct: number;
  stars: number;
  paintId: PaintLiveryId;
  isGuestPersonalBest: boolean;
}

export interface SubmitLeaderboardResult {
  submitted: boolean;
  submittedEntryId: string | null;
  globalEntries: LeaderboardEntryRecord[];
  regionalEntries: LeaderboardEntryRecord[];
  globalRank: number | null;
  regionalRank: number | null;
}

async function upsertBoardEntry(
  boardId: string,
  entryId: string,
  isSignedIn: boolean,
  driverUid: string | null,
  baseFields: {
    levelIndex: number;
    levelName: string;
    region: LeaderboardRegion;
    driverName: string;
    clearTimeMs: number;
    shiftScore: number;
    clearedPct: number;
    stars: number;
    paintId: PaintLiveryId;
  },
): Promise<boolean> {
  const docPath = `leaderboards/${boardId}/entries/${entryId}`;
  const docRef = doc(db, 'leaderboards', boardId, 'entries', entryId);

  if (isSignedIn && driverUid) {
    let existingSnap;
    try {
      existingSnap = await getDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }

    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      const prevTimeMs =
        typeof existingData.clearTimeMs === 'number' ? existingData.clearTimeMs : Infinity;
      if (baseFields.clearTimeMs < prevTimeMs) {
        try {
          await updateDoc(docRef, {
            driverName: baseFields.driverName,
            region: baseFields.region,
            clearTimeMs: baseFields.clearTimeMs,
            shiftScore: baseFields.shiftScore,
            clearedPct: baseFields.clearedPct,
            stars: baseFields.stars,
            paintId: baseFields.paintId,
            updatedAt: serverTimestamp(),
          });
          return true;
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, docPath);
        }
      }
      return false;
    }

    try {
      await setDoc(docRef, {
        ...baseFields,
        driverUid,
        isSignedIn: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }

  try {
    await setDoc(docRef, {
      ...baseFields,
      isSignedIn: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function submitLeaderboardRun(
  params: SubmitLeaderboardParams,
): Promise<SubmitLeaderboardResult> {
  const levelIndex = Math.max(0, Math.min(24, Math.floor(params.stageIndex)));
  const levelName = params.stageName.trim().slice(0, 60) || `Level ${levelIndex + 1}`;
  const region = sanitizeRegion(params.region);
  const clearTimeMs = Math.max(500, Math.min(36000000, Math.round(params.clearTimeMs)));
  const shiftScore = Math.max(0, Math.min(10000000, Math.round(params.shiftScore)));
  const clearedPct = Math.max(1, Math.min(100, Math.round(params.clearedPct)));
  const stars = Math.max(1, Math.min(3, Math.round(params.stars)));
  const paintId = sanitizePaintId(params.paintId);

  const currentUser = auth.currentUser;
  const isVerifiedSignedIn = Boolean(currentUser && currentUser.emailVerified);
  const canSubmit = isVerifiedSignedIn || currentUser === null;

  const fallbackName = isVerifiedSignedIn
    ? currentUser?.displayName || 'Alpine Driver'
    : 'Guest Driver';
  const driverName = (params.driverName.trim() || fallbackName).slice(0, 40);

  const globalBoardId = getBoardId(levelIndex, 'GLOBAL');
  const regionalBoardId = getBoardId(levelIndex, region);

  let submitted = false;
  let submittedEntryId: string | null = null;

  if (canSubmit && (isVerifiedSignedIn || params.isGuestPersonalBest)) {
    const entryId =
      isVerifiedSignedIn && currentUser
        ? `u_${currentUser.uid}`.slice(0, 128)
        : makeGuestEntryId();
    const driverUid =
      isVerifiedSignedIn && currentUser ? currentUser.uid.slice(0, 128) : null;

    const baseFields = {
      levelIndex,
      levelName,
      region,
      driverName,
      clearTimeMs,
      shiftScore,
      clearedPct,
      stars,
      paintId,
    };

    const [globalWrote, regionalWrote] = await Promise.all([
      upsertBoardEntry(globalBoardId, entryId, isVerifiedSignedIn, driverUid, baseFields),
      upsertBoardEntry(regionalBoardId, entryId, isVerifiedSignedIn, driverUid, baseFields),
    ]);

    submitted = globalWrote || regionalWrote;
    submittedEntryId = entryId;
  }

  const [globalEntries, regionalEntries] = await Promise.all([
    fetchLevelLeaderboard(levelIndex, 'GLOBAL'),
    fetchLevelLeaderboard(levelIndex, region),
  ]);

  const matchEntryId =
    isVerifiedSignedIn && currentUser
      ? `u_${currentUser.uid}`.slice(0, 128)
      : submittedEntryId;

  const findRank = (rows: LeaderboardEntryRecord[]): number | null => {
    if (!matchEntryId) return null;
    const idx = rows.findIndex((row) => row.id === matchEntryId);
    return idx >= 0 ? idx + 1 : null;
  };

  return {
    submitted,
    submittedEntryId: matchEntryId,
    globalEntries,
    regionalEntries,
    globalRank: findRank(globalEntries),
    regionalRank: findRank(regionalEntries),
  };
}
