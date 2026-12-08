import {
  CameraViewMode,
  CrateReward,
  GameSettings,
  LeaderboardRegion,
  PaintLiveryDef,
  PaintLiveryId,
  SaveData,
  UpgradeDef,
  UpgradeKey,
  UpgradeLevels,
} from './types';

const STORAGE_KEY = 'frostline_plow_save_v1';
export const TOTAL_CAMPAIGN_LEVELS = 25;

export const LEADERBOARD_REGIONS: {
  id: LeaderboardRegion;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'NA', label: 'North America', shortLabel: 'NA' },
  { id: 'EU', label: 'Europe', shortLabel: 'EU' },
  { id: 'APAC', label: 'Asia-Pacific', shortLabel: 'APAC' },
  { id: 'LATAM', label: 'Latin America', shortLabel: 'LATAM' },
  { id: 'MEA', label: 'Middle East & Africa', shortLabel: 'MEA' },
];

export const CAMERA_VIEWS: {
  id: CameraViewMode;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'normal',
    label: 'Normal (Isometric)',
    shortLabel: 'Normal',
    description: 'Classic elevated isometric view over the snow-covered village.',
  },
  {
    id: 'inside',
    label: 'Inside Vehicle',
    shortLabel: 'Inside Cab',
    description: 'First-person cockpit view with rotating wheel, gauges, and front blade.',
  },
  {
    id: 'chase',
    label: 'Back View',
    shortLabel: 'Back View',
    description: 'Dynamic third-person chase camera trailing behind your snowplow.',
  },
  {
    id: 'hood',
    label: 'Front Hood',
    shortLabel: 'Hood',
    description: 'Low action view mounted over the hood and hydraulic V-plow blade.',
  },
  {
    id: 'side',
    label: 'Quarter Hero',
    shortLabel: 'Quarter',
    description: 'Low rear-quarter angle showcasing drifts, tires, and aurora sky.',
  },
  {
    id: 'topdown',
    label: 'Overhead Drone',
    shortLabel: 'Overhead',
    description: 'High bird’s-eye view to spot remaining snowdrifts and driveways.',
  },
];

export function detectDefaultRegion(): LeaderboardRegion {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.startsWith('Europe/')) return 'EU';
    if (tz.startsWith('Asia/') || tz.startsWith('Australia/') || tz.startsWith('Pacific/')) {
      return 'APAC';
    }
    if (tz.startsWith('Africa/')) return 'MEA';
    if (
      tz.startsWith('America/Sao_Paulo') ||
      tz.startsWith('America/Argentina') ||
      tz.startsWith('America/Bogota') ||
      tz.startsWith('America/Lima') ||
      tz.startsWith('America/Santiago') ||
      tz.startsWith('America/Mexico_City')
    ) {
      return 'LATAM';
    }
    return 'NA';
  } catch {
    return 'NA';
  }
}

export const PAINT_LIVERIES: PaintLiveryDef[] = [
  {
    id: 'hearth-gold',
    name: 'Hearth Gold',
    bodyHex: '#f59e0b',
    accentHex: '#fef3c7',
    metalness: 0.24,
    roughness: 0.34,
  },
  {
    id: 'aurora-teal',
    name: 'Aurora Teal',
    bodyHex: '#14b8a6',
    accentHex: '#99f6e4',
    metalness: 0.38,
    roughness: 0.26,
  },
  {
    id: 'alpine-cyan',
    name: 'Alpine Cyan',
    bodyHex: '#0ea5e9',
    accentHex: '#bae6fd',
    metalness: 0.36,
    roughness: 0.25,
  },
  {
    id: 'crimson-rescue',
    name: 'Crimson Rescue',
    bodyHex: '#e11d48',
    accentHex: '#fecdd3',
    metalness: 0.3,
    roughness: 0.28,
  },
  {
    id: 'glacier-pearl',
    name: 'Glacier Pearl',
    bodyHex: '#e2e8f0',
    accentHex: '#38bdf8',
    metalness: 0.45,
    roughness: 0.2,
  },
  {
    id: 'starlight-violet',
    name: 'Starlight Violet',
    bodyHex: '#7c3aed',
    accentHex: '#ddd6fe',
    metalness: 0.42,
    roughness: 0.24,
  },
  {
    id: 'pine-emerald',
    name: 'Pine Emerald',
    bodyHex: '#10b981',
    accentHex: '#a7f3d0',
    metalness: 0.34,
    roughness: 0.28,
  },
];

export function getPaintLivery(id: PaintLiveryId): PaintLiveryDef {
  return PAINT_LIVERIES.find((p) => p.id === id) ?? PAINT_LIVERIES[0];
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'bladeWidth',
    name: 'V-Plow Blade',
    tagline: 'Widens your steel plow swath & pushes bigger snow berms.',
    maxLevel: 4,
    baseCost: 85,
    costMultiplier: 1.65,
    statLabel: (lvl) => `${(2.4 + lvl * 0.45).toFixed(1)}m Swath`,
  },
  {
    key: 'turboBoiler',
    name: 'Turbo Boiler',
    tagline: 'Expands boost tank capacity and supercharges recharge rate.',
    maxLevel: 4,
    baseCost: 90,
    costMultiplier: 1.65,
    statLabel: (lvl) => `+${lvl * 25}% Boost`,
  },
  {
    key: 'studdedTires',
    name: 'Studded Tires',
    tagline: 'Sharpens drift grip, cornering snap, and icy road traction.',
    maxLevel: 4,
    baseCost: 75,
    costMultiplier: 1.6,
    statLabel: (lvl) => `${100 + lvl * 18}% Grip`,
  },
  {
    key: 'heatedBlower',
    name: 'Side Snow-Thrower',
    tagline: 'Melts deep snowdrifts faster and widens side-clearing plume.',
    maxLevel: 4,
    baseCost: 110,
    costMultiplier: 1.7,
    statLabel: (lvl) => `+${lvl * 20}% Clear Power`,
  },
  {
    key: 'alpineLamps',
    name: 'Halogen Rig',
    tagline: 'Brightens twin cab beams & amber beacon for snowy nights.',
    maxLevel: 4,
    baseCost: 65,
    costMultiplier: 1.55,
    statLabel: (lvl) => `Tier ${lvl + 1} Beam`,
  },
];

export const DEFAULT_UPGRADES: UpgradeLevels = {
  bladeWidth: 0,
  turboBoiler: 0,
  studdedTires: 0,
  heatedBlower: 0,
  alpineLamps: 0,
};

export const DEFAULT_SETTINGS: GameSettings = {
  theme: 'dark',
  engineVroom: 'balanced',
  autoCycleTime: true,
  snowfall: 'normal',
  cameraZoom: 'standard',
  cameraView: 'normal',
  bladeTrail: 'standard',
  steering: 'balanced',
  speedUnit: 'kmh',
  showCallouts: true,
};

export function createDefaultSave(): SaveData {
  return {
    snowBucks: 0,
    unlockedStageIndex: 0,
    upgrades: { ...DEFAULT_UPGRADES },
    stageRecords: {},
    muted: false,
    unlockedPaints: ['hearth-gold'],
    selectedPaint: 'hearth-gold',
    claimedCrateLevels: [],
    region: detectDefaultRegion(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const rawSettings = (parsed.settings || {}) as Partial<GameSettings>;
    const validPaintIds = new Set(PAINT_LIVERIES.map((p) => p.id));
    const unlockedPaints = Array.isArray(parsed.unlockedPaints)
      ? parsed.unlockedPaints.filter((id): id is PaintLiveryId => validPaintIds.has(id))
      : ['hearth-gold' as PaintLiveryId];
    if (!unlockedPaints.includes('hearth-gold')) {
      unlockedPaints.unshift('hearth-gold');
    }
    const selectedPaint =
      parsed.selectedPaint && unlockedPaints.includes(parsed.selectedPaint)
        ? parsed.selectedPaint
        : 'hearth-gold';
    const validRegions = new Set<LeaderboardRegion>(['NA', 'EU', 'APAC', 'LATAM', 'MEA']);
    const region =
      parsed.region && validRegions.has(parsed.region)
        ? parsed.region
        : detectDefaultRegion();

    return {
      snowBucks: typeof parsed.snowBucks === 'number' ? Math.max(0, Math.floor(parsed.snowBucks)) : 0,
      unlockedStageIndex:
        typeof parsed.unlockedStageIndex === 'number'
          ? Math.max(0, Math.min(TOTAL_CAMPAIGN_LEVELS - 1, Math.floor(parsed.unlockedStageIndex)))
          : 0,
      upgrades: {
        ...DEFAULT_UPGRADES,
        ...(parsed.upgrades || {}),
      },
      stageRecords: parsed.stageRecords || {},
      muted: Boolean(parsed.muted),
      unlockedPaints,
      selectedPaint,
      claimedCrateLevels: Array.isArray(parsed.claimedCrateLevels)
        ? parsed.claimedCrateLevels.filter((n): n is number => typeof n === 'number')
        : [],
      region,
      settings: {
        ...DEFAULT_SETTINGS,
        ...rawSettings,
        theme: rawSettings.theme === 'light' ? 'light' : 'dark',
        engineVroom:
          rawSettings.engineVroom === 'quiet' || rawSettings.engineVroom === 'roar'
            ? rawSettings.engineVroom
            : 'balanced',
        autoCycleTime: rawSettings.autoCycleTime !== false,
        snowfall:
          rawSettings.snowfall === 'flurry' || rawSettings.snowfall === 'blizzard'
            ? rawSettings.snowfall
            : 'normal',
        cameraZoom:
          rawSettings.cameraZoom === 'close' || rawSettings.cameraZoom === 'wide'
            ? rawSettings.cameraZoom
            : 'standard',
        cameraView:
          rawSettings.cameraView === 'inside' ||
          rawSettings.cameraView === 'chase' ||
          rawSettings.cameraView === 'hood' ||
          rawSettings.cameraView === 'side' ||
          rawSettings.cameraView === 'topdown'
            ? rawSettings.cameraView
            : 'normal',
        bladeTrail:
          rawSettings.bladeTrail === 'off' || rawSettings.bladeTrail === 'long'
            ? rawSettings.bladeTrail
            : 'standard',
        steering:
          rawSettings.steering === 'relaxed' || rawSettings.steering === 'sharp'
            ? rawSettings.steering
            : 'balanced',
        speedUnit: rawSettings.speedUnit === 'mph' ? 'mph' : 'kmh',
        showCallouts: rawSettings.showCallouts !== false,
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function saveSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): number {
  if (currentLevel >= def.maxLevel) return 0;
  return Math.round((def.baseCost * Math.pow(def.costMultiplier, currentLevel)) / 5) * 5;
}

export interface ComputedTruckStats {
  bladeHalfWidth: number;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  grip: number;
  turboCapacitySec: number;
  turboRechargeRate: number;
  turboSpeedMult: number;
  driftPunch: number;
  deepDriftResistance: number;
  lampIntensity: number;
}

export function computeTruckStats(upgrades: UpgradeLevels): ComputedTruckStats {
  const bladeLvl = upgrades.bladeWidth ?? 0;
  const turboLvl = upgrades.turboBoiler ?? 0;
  const tireLvl = upgrades.studdedTires ?? 0;
  const blowerLvl = upgrades.heatedBlower ?? 0;
  const lampLvl = upgrades.alpineLamps ?? 0;

  return {
    bladeHalfWidth: 1.35 + bladeLvl * 0.28,
    maxSpeed: 17.8 + turboLvl * 1.1 + blowerLvl * 0.45,
    accel: 34.0 + tireLvl * 2.5 + turboLvl * 1.8,
    turnSpeed: 3.1 + tireLvl * 0.25,
    grip: 6.8 + tireLvl * 1.25,
    turboCapacitySec: 2.8 + turboLvl * 0.65,
    turboRechargeRate: 0.36 + turboLvl * 0.08,
    turboSpeedMult: 1.56 + turboLvl * 0.08,
    driftPunch: 1.0 + blowerLvl * 0.22,
    deepDriftResistance: Math.max(0.2, 0.5 - blowerLvl * 0.08),
    lampIntensity: 1.15 + lampLvl * 0.55,
  };
}

export function getUpgradeDef(key: UpgradeKey): UpgradeDef {
  return UPGRADE_DEFS.find((d) => d.key === key)!;
}

const PAINT_UNLOCK_SCHEDULE: Record<number, PaintLiveryId> = {
  2: 'aurora-teal',
  5: 'alpine-cyan',
  9: 'crimson-rescue',
  13: 'glacier-pearl',
  17: 'starlight-violet',
  21: 'pine-emerald',
};

const UPGRADE_CRATE_LEVELS = new Set([3, 7, 11, 15, 19, 23]);

export function buildLevelCrateReward(
  stageIndex: number,
  currentUpgrades: UpgradeLevels,
  unlockedPaints: PaintLiveryId[],
  claimedCrateLevels: number[],
): CrateReward {
  const levelNumber = stageIndex + 1;
  if (claimedCrateLevels.includes(levelNumber)) {
    return {
      levelNumber,
      kind: 'bucks',
      title: 'Replay Appreciation Bonus',
      description: `Mystery crate for Level ${levelNumber} was already opened — villagers chipped in extra coffee & Snow Bucks!`,
      bonusBucks: 35 + levelNumber * 4,
      alreadyClaimed: true,
    };
  }

  const paintId = PAINT_UNLOCK_SCHEDULE[levelNumber];
  if (paintId && !unlockedPaints.includes(paintId)) {
    const paint = getPaintLivery(paintId);
    return {
      levelNumber,
      kind: 'paint',
      title: `${paint.name} Rig Paint Unlocked!`,
      description: `Villagers gifted a metallic clearcoat ${paint.name} paint finish plus bonus Snow Bucks.`,
      bonusBucks: 65 + levelNumber * 8,
      paintId,
      paintName: paint.name,
      paintHex: paint.bodyHex,
    };
  }

  if (UPGRADE_CRATE_LEVELS.has(levelNumber)) {
    const candidate = UPGRADE_DEFS.find((def) => (currentUpgrades[def.key] ?? 0) < def.maxLevel);
    if (candidate) {
      return {
        levelNumber,
        kind: 'upgrade',
        title: `Free Mechanic Otto Tune: ${candidate.name}!`,
        description: `Otto dropped a complimentary ${candidate.name} upgrade crate plus extra Snow Bucks!`,
        bonusBucks: 60 + levelNumber * 7,
        upgradeKey: candidate.key,
        upgradeName: candidate.name,
      };
    }
  }

  const chestTitles = [
    'Mayor’s Hearth Gold Stash',
    'Aurora Crystal Supply Crate',
    'Glacier Express Tip Jar',
    'Bakery Cinnamon Gold Box',
    'Summit Bell-Tower Treasury',
  ];
  const title =
    levelNumber === TOTAL_CAMPAIGN_LEVELS
      ? 'Grand Aurora Champion Treasury'
      : chestTitles[levelNumber % chestTitles.length];
  const bonusBucks = 85 + levelNumber * 14;

  return {
    levelNumber,
    kind: 'bucks',
    title,
    description: `Level ${levelNumber} surprise crate burst open with $${bonusBucks} bonus Snow Bucks!`,
    bonusBucks,
  };
}
