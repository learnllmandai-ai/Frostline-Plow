import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './auth';
import {
  BLADE_STYLES,
  createDefaultSave,
  LEADERBOARD_REGIONS,
  PAINT_LIVERIES,
  ROOF_GEARS,
  sanitizeSaveData,
  TOTAL_CAMPAIGN_LEVELS,
  UNDERGLOW_OPTIONS,
} from './persistence';
import { SaveData } from './types';

const VALID_PAINTS = new Set(PAINT_LIVERIES.map((p) => p.id));
const VALID_BLADES = new Set(BLADE_STYLES.map((b) => b.id));
const VALID_ROOFS = new Set(ROOF_GEARS.map((g) => g.id));
const VALID_GLOWS = new Set(UNDERGLOW_OPTIONS.map((u) => u.id));
const VALID_REGIONS = new Set(LEADERBOARD_REGIONS.map((r) => r.id));
const VALID_STAGE_IDS = new Set(
  Array.from({ length: TOTAL_CAMPAIGN_LEVELS }, (_, i) => `level-${String(i + 1).padStart(2, '0')}`),
);

const existingUserDocs = new Set<string>();

function buildSanitizedFirestoreFields(rawSave: SaveData) {
  const clean = sanitizeSaveData(rawSave);

  const unlockedPaints = Array.from(
    new Set(clean.unlockedPaints.filter((id) => VALID_PAINTS.has(id))),
  );
  if (!unlockedPaints.includes('hearth-gold')) unlockedPaints.unshift('hearth-gold');

  const unlockedBladeStyles = Array.from(
    new Set(clean.unlockedBladeStyles.filter((id) => VALID_BLADES.has(id))),
  );
  if (!unlockedBladeStyles.includes('v-blade')) unlockedBladeStyles.unshift('v-blade');

  const unlockedRoofGears = Array.from(
    new Set(clean.unlockedRoofGears.filter((id) => VALID_ROOFS.has(id))),
  );
  if (!unlockedRoofGears.includes('none')) unlockedRoofGears.unshift('none');

  const unlockedUnderglows = Array.from(
    new Set(clean.unlockedUnderglows.filter((id) => VALID_GLOWS.has(id))),
  );
  if (!unlockedUnderglows.includes('off')) unlockedUnderglows.unshift('off');

  const stageRecords: Record<string, {
    bestScore: number;
    bestTimeSec: number;
    bestTimeMs: number;
    stars: number;
    bestClearedPct: number;
  }> = {};

  for (const [key, rec] of Object.entries(clean.stageRecords)) {
    if (!VALID_STAGE_IDS.has(key) || !rec || typeof rec !== 'object') continue;
    const bestTimeSec =
      typeof rec.bestTimeSec === 'number' && Number.isFinite(rec.bestTimeSec)
        ? Math.max(1, Math.min(36000, Math.round(rec.bestTimeSec)))
        : 60;
    const bestTimeMs =
      typeof rec.bestTimeMs === 'number' && Number.isFinite(rec.bestTimeMs)
        ? Math.max(500, Math.min(36000000, Math.round(rec.bestTimeMs)))
        : bestTimeSec * 1000;
    stageRecords[key] = {
      bestScore: Math.max(0, Math.min(10000000, Math.round(rec.bestScore || 0))),
      bestTimeSec,
      bestTimeMs,
      stars: Math.max(1, Math.min(3, Math.round(rec.stars || 1))),
      bestClearedPct: Math.max(1, Math.min(100, Math.round(rec.bestClearedPct || 100))),
    };
  }

  const claimedCrateLevels = Array.from(
    new Set(
      clean.claimedCrateLevels
        .map((n) => Math.round(n))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_CAMPAIGN_LEVELS),
    ),
  ).slice(0, TOTAL_CAMPAIGN_LEVELS);

  const clampUpgrade = (v: number) => Math.max(0, Math.min(4, Math.round(v || 0)));

  return {
    snowBucks: Math.max(0, Math.min(100000000, Math.round(clean.snowBucks))),
    unlockedStageIndex: Math.max(
      0,
      Math.min(TOTAL_CAMPAIGN_LEVELS - 1, Math.round(clean.unlockedStageIndex)),
    ),
    upgrades: {
      bladeWidth: clampUpgrade(clean.upgrades.bladeWidth),
      turboBoiler: clampUpgrade(clean.upgrades.turboBoiler),
      studdedTires: clampUpgrade(clean.upgrades.studdedTires),
      heatedBlower: clampUpgrade(clean.upgrades.heatedBlower),
      alpineLamps: clampUpgrade(clean.upgrades.alpineLamps),
    },
    stageRecords,
    muted: Boolean(clean.muted),
    unlockedPaints: unlockedPaints.slice(0, 7),
    selectedPaint: VALID_PAINTS.has(clean.selectedPaint) ? clean.selectedPaint : 'hearth-gold',
    unlockedBladeStyles: unlockedBladeStyles.slice(0, 3),
    selectedBladeStyle: VALID_BLADES.has(clean.selectedBladeStyle)
      ? clean.selectedBladeStyle
      : 'v-blade',
    unlockedRoofGears: unlockedRoofGears.slice(0, 4),
    selectedRoofGear: VALID_ROOFS.has(clean.selectedRoofGear) ? clean.selectedRoofGear : 'none',
    unlockedUnderglows: unlockedUnderglows.slice(0, 4),
    selectedUnderglow: VALID_GLOWS.has(clean.selectedUnderglow) ? clean.selectedUnderglow : 'off',
    driveTune: clean.driveTune,
    claimedCrateLevels,
    region: VALID_REGIONS.has(clean.region) ? clean.region : 'NA',
    settings: {
      theme: clean.settings.theme,
      engineVroom: clean.settings.engineVroom,
      autoCycleTime: Boolean(clean.settings.autoCycleTime),
      snowfall: clean.settings.snowfall,
      cameraZoom: clean.settings.cameraZoom,
      cameraView: clean.settings.cameraView,
      bladeTrail: clean.settings.bladeTrail,
      steering: clean.settings.steering,
      speedUnit: clean.settings.speedUnit,
      showCallouts: Boolean(clean.settings.showCallouts),
    },
  };
}

export async function loadUserProgress(
  uid: string,
): Promise<{ save: SaveData; existed: boolean }> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) {
    return { save: createDefaultSave(), existed: false };
  }

  const docPath = `userProgress/${uid}`;
  const docRef = doc(db, 'userProgress', uid);

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      existingUserDocs.add(uid);
      return {
        save: sanitizeSaveData(snap.data()),
        existed: true,
      };
    }
    existingUserDocs.delete(uid);
    return {
      save: createDefaultSave(),
      existed: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveUserProgress(uid: string, save: SaveData): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return;

  const docPath = `userProgress/${uid}`;
  const docRef = doc(db, 'userProgress', uid);
  const fields = buildSanitizedFirestoreFields(save);

  if (!existingUserDocs.has(uid)) {
    let existsNow = false;
    try {
      const snap = await getDoc(docRef);
      existsNow = snap.exists();
      if (existsNow) existingUserDocs.add(uid);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }

    if (!existsNow) {
      try {
        await setDoc(docRef, {
          ownerUid: uid,
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        existingUserDocs.add(uid);
        return;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, docPath);
      }
    }
  }

  try {
    await updateDoc(docRef, {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteUserProgress(uid: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return;

  const docPath = `userProgress/${uid}`;
  try {
    await deleteDoc(doc(db, 'userProgress', uid));
    existingUserDocs.delete(uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
