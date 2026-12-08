import { SaveData, UpgradeDef, UpgradeKey, UpgradeLevels } from './types';

const STORAGE_KEY = 'frostline_plow_save_v1';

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

export function createDefaultSave(): SaveData {
  return {
    snowBucks: 0,
    unlockedStageIndex: 0,
    upgrades: { ...DEFAULT_UPGRADES },
    stageRecords: {},
    muted: false,
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      snowBucks: typeof parsed.snowBucks === 'number' ? Math.max(0, Math.floor(parsed.snowBucks)) : 0,
      unlockedStageIndex:
        typeof parsed.unlockedStageIndex === 'number'
          ? Math.max(0, Math.min(3, Math.floor(parsed.unlockedStageIndex)))
          : 0,
      upgrades: {
        ...DEFAULT_UPGRADES,
        ...(parsed.upgrades || {}),
      },
      stageRecords: parsed.stageRecords || {},
      muted: Boolean(parsed.muted),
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
