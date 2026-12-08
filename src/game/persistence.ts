import {
  BladeStyleId,
  CameraViewMode,
  CrateReward,
  DriveTuneId,
  GameSettings,
  LeaderboardRegion,
  PaintLiveryDef,
  PaintLiveryId,
  RigCustomization,
  RoofGearId,
  SaveData,
  UnderglowId,
  UpgradeDef,
  UpgradeKey,
  UpgradeLevels,
} from './types';

const LEGACY_STORAGE_KEY = 'frostline_plow_save_v1';
const UI_PREFS_STORAGE_KEY = 'frostline_plow_ui_prefs_v1';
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

export const CAMERA_VIEW_TIME_LIMIT_SEC = 300;

export function formatCountdownMmSs(totalSec: number): string {
  const clamped = Math.max(0, Math.ceil(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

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

export const PAINT_BUY_COST: Record<PaintLiveryId, number> = {
  'hearth-gold': 0,
  'aurora-teal': 120,
  'alpine-cyan': 160,
  'crimson-rescue': 210,
  'glacier-pearl': 260,
  'starlight-violet': 320,
  'pine-emerald': 380,
};

export interface BladeStyleDef {
  id: BladeStyleId;
  name: string;
  tagline: string;
  cost: number;
  bonusLabel: string;
  swathBonus: number;
  driftPunchBonus: number;
}

export const BLADE_STYLES: BladeStyleDef[] = [
  {
    id: 'v-blade',
    name: 'Standard V-Blade',
    tagline: 'Balanced wedge wing engineered for village streets.',
    cost: 0,
    bonusLabel: 'Standard Geometry',
    swathBonus: 0,
    driftPunchBonus: 0,
  },
  {
    id: 'dozer-wing',
    name: 'Box Dozer Wing',
    tagline: 'Heavy-duty straight pusher with steel side spill-guards.',
    cost: 140,
    bonusLabel: '+0.35m Swath',
    swathBonus: 0.35,
    driftPunchBonus: 0.08,
  },
  {
    id: 'aurora-scoop',
    name: 'Twin-Turbine Scoop',
    tagline: 'Flared high-velocity curl blade that slices tall drifts.',
    cost: 260,
    bonusLabel: '+0.55m Swath & +15% Punch',
    swathBonus: 0.55,
    driftPunchBonus: 0.15,
  },
];

export interface RoofGearDef {
  id: RoofGearId;
  name: string;
  tagline: string;
  cost: number;
  bonusLabel: string;
}

export const ROOF_GEARS: RoofGearDef[] = [
  {
    id: 'none',
    name: 'Factory Cab Roof',
    tagline: 'Streamlined factory roof with single amber beacon.',
    cost: 0,
    bonusLabel: 'Baseline Profile',
  },
  {
    id: 'strobe-bar',
    name: 'Dual Aurora Strobe',
    tagline: 'Wide cyan-amber emergency roof lightbar for night storms.',
    cost: 110,
    bonusLabel: '+20% Beam Power',
  },
  {
    id: 'alpine-rack',
    name: 'Expedition Ski Rack',
    tagline: 'Tubular expedition roof cage with rescue shovel & boards.',
    cost: 180,
    bonusLabel: '+12% Drift Crawl',
  },
  {
    id: 'salt-spreader',
    name: 'Salt Hopper Rig',
    tagline: 'Illuminated rear rotary spreader boosting black-ice bite.',
    cost: 250,
    bonusLabel: '+15% Ice Grip',
  },
];

export interface UnderglowDef {
  id: UnderglowId;
  name: string;
  cost: number;
  hex: string | null;
}

export const UNDERGLOW_OPTIONS: UnderglowDef[] = [
  { id: 'off', name: 'No Underglow', cost: 0, hex: null },
  { id: 'aurora-teal', name: 'Aurora Teal LED', cost: 95, hex: '#2dd4bf' },
  { id: 'hearth-amber', name: 'Hearth Gold LED', cost: 95, hex: '#f59e0b' },
  { id: 'alpine-cyan', name: 'Alpine Cyan LED', cost: 120, hex: '#38bdf8' },
];

export interface DriveTuneDef {
  id: DriveTuneId;
  name: string;
  tagline: string;
  statSummary: string;
}

export const DRIVE_TUNES: DriveTuneDef[] = [
  {
    id: 'balanced',
    name: 'Balanced Utility',
    tagline: 'Even top speed, steady cornering grip, and smooth turbo burn.',
    statSummary: '100% Speed · 100% Grip',
  },
  {
    id: 'torque',
    name: 'Deep-Snow Torque',
    tagline: 'Low-gear traction built to power straight through deep storm drifts.',
    statSummary: '+20% Drift Punch · -5% Top Speed',
  },
  {
    id: 'sprint',
    name: 'Ice-Sprint Diff',
    tagline: 'Tall gear ratio and crisp turn-in for chasing Global Top 10 times.',
    statSummary: '+10% Speed & Turn · +8% Turbo Burn',
  },
];

export const DEFAULT_RIG_CUSTOMIZATION: RigCustomization = {
  bladeStyle: 'v-blade',
  roofGear: 'none',
  underglow: 'off',
  driveTune: 'balanced',
};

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
    unlockedBladeStyles: ['v-blade'],
    selectedBladeStyle: 'v-blade',
    unlockedRoofGears: ['none'],
    selectedRoofGear: 'none',
    unlockedUnderglows: ['off'],
    selectedUnderglow: 'off',
    driveTune: 'balanced',
    claimedCrateLevels: [],
    region: detectDefaultRegion(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function sanitizeSaveData(raw: unknown): SaveData {
  try {
    if (!raw || typeof raw !== 'object') return createDefaultSave();
    const parsed = raw as Partial<SaveData> & {
      settings?: Partial<GameSettings> & { cameraView?: string };
    };
    const rawSettings = (parsed.settings || {}) as Partial<GameSettings> & {
      cameraView?: string;
    };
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

    const validBlades = new Set<BladeStyleId>(['v-blade', 'dozer-wing', 'aurora-scoop']);
    const unlockedBladeStyles = Array.isArray(parsed.unlockedBladeStyles)
      ? parsed.unlockedBladeStyles.filter((id): id is BladeStyleId => validBlades.has(id))
      : ['v-blade' as BladeStyleId];
    if (!unlockedBladeStyles.includes('v-blade')) unlockedBladeStyles.unshift('v-blade');
    const selectedBladeStyle =
      parsed.selectedBladeStyle && unlockedBladeStyles.includes(parsed.selectedBladeStyle)
        ? parsed.selectedBladeStyle
        : 'v-blade';

    const validRoofs = new Set<RoofGearId>(['none', 'strobe-bar', 'alpine-rack', 'salt-spreader']);
    const unlockedRoofGears = Array.isArray(parsed.unlockedRoofGears)
      ? parsed.unlockedRoofGears.filter((id): id is RoofGearId => validRoofs.has(id))
      : ['none' as RoofGearId];
    if (!unlockedRoofGears.includes('none')) unlockedRoofGears.unshift('none');
    const selectedRoofGear =
      parsed.selectedRoofGear && unlockedRoofGears.includes(parsed.selectedRoofGear)
        ? parsed.selectedRoofGear
        : 'none';

    const validGlows = new Set<UnderglowId>(['off', 'aurora-teal', 'hearth-amber', 'alpine-cyan']);
    const unlockedUnderglows = Array.isArray(parsed.unlockedUnderglows)
      ? parsed.unlockedUnderglows.filter((id): id is UnderglowId => validGlows.has(id))
      : ['off' as UnderglowId];
    if (!unlockedUnderglows.includes('off')) unlockedUnderglows.unshift('off');
    const selectedUnderglow =
      parsed.selectedUnderglow && unlockedUnderglows.includes(parsed.selectedUnderglow)
        ? parsed.selectedUnderglow
        : 'off';

    const driveTune: DriveTuneId =
      parsed.driveTune === 'torque' || parsed.driveTune === 'sprint'
        ? parsed.driveTune
        : 'balanced';

    const validRegions = new Set<LeaderboardRegion>(['NA', 'EU', 'APAC', 'LATAM', 'MEA']);
    const region =
      parsed.region && validRegions.has(parsed.region)
        ? parsed.region
        : detectDefaultRegion();

    const parsedCameraView =
      rawSettings.cameraView === 'inside' ||
      rawSettings.cameraView === 'chase' ||
      rawSettings.cameraView === 'side' ||
      rawSettings.cameraView === 'topdown'
        ? rawSettings.cameraView
        : 'normal';

    const rawUpgrades = parsed.upgrades || ({} as Partial<UpgradeLevels>);
    const clampLvl = (v: unknown) =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(4, Math.floor(v))) : 0;

    return {
      snowBucks:
        typeof parsed.snowBucks === 'number' && Number.isFinite(parsed.snowBucks)
          ? Math.max(0, Math.floor(parsed.snowBucks))
          : 0,
      unlockedStageIndex:
        typeof parsed.unlockedStageIndex === 'number' && Number.isFinite(parsed.unlockedStageIndex)
          ? Math.max(0, Math.min(TOTAL_CAMPAIGN_LEVELS - 1, Math.floor(parsed.unlockedStageIndex)))
          : 0,
      upgrades: {
        bladeWidth: clampLvl(rawUpgrades.bladeWidth),
        turboBoiler: clampLvl(rawUpgrades.turboBoiler),
        studdedTires: clampLvl(rawUpgrades.studdedTires),
        heatedBlower: clampLvl(rawUpgrades.heatedBlower),
        alpineLamps: clampLvl(rawUpgrades.alpineLamps),
      },
      stageRecords: parsed.stageRecords && typeof parsed.stageRecords === 'object' ? parsed.stageRecords : {},
      muted: Boolean(parsed.muted),
      unlockedPaints,
      selectedPaint,
      unlockedBladeStyles,
      selectedBladeStyle,
      unlockedRoofGears,
      selectedRoofGear,
      unlockedUnderglows,
      selectedUnderglow,
      driveTune,
      claimedCrateLevels: Array.isArray(parsed.claimedCrateLevels)
        ? parsed.claimedCrateLevels.filter(
            (n): n is number => typeof n === 'number' && n >= 1 && n <= TOTAL_CAMPAIGN_LEVELS,
          )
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
        cameraView: parsedCameraView,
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

export function createGuestSessionSave(): SaveData {
  const fresh = createDefaultSave();
  try {
    // Clear legacy shared progress key so guest runs never inherit stale campaign saves
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    const rawPrefs = window.localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!rawPrefs) return fresh;
    const prefs = JSON.parse(rawPrefs) as {
      muted?: boolean;
      region?: LeaderboardRegion;
      theme?: 'dark' | 'light';
      speedUnit?: 'kmh' | 'mph';
    };
    const validRegions = new Set<LeaderboardRegion>(['NA', 'EU', 'APAC', 'LATAM', 'MEA']);
    return {
      ...fresh,
      muted: Boolean(prefs.muted),
      region: prefs.region && validRegions.has(prefs.region) ? prefs.region : fresh.region,
      settings: {
        ...fresh.settings,
        theme: prefs.theme === 'light' ? 'light' : 'dark',
        speedUnit: prefs.speedUnit === 'mph' ? 'mph' : 'kmh',
      },
    };
  } catch {
    return fresh;
  }
}

export function saveUiPrefs(data: SaveData): void {
  try {
    window.localStorage.setItem(
      UI_PREFS_STORAGE_KEY,
      JSON.stringify({
        muted: data.muted,
        region: data.region,
        theme: data.settings.theme,
        speedUnit: data.settings.speedUnit,
      }),
    );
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

export function computeTruckStats(
  upgrades: UpgradeLevels,
  rig: RigCustomization = DEFAULT_RIG_CUSTOMIZATION,
): ComputedTruckStats {
  const bladeLvl = upgrades.bladeWidth ?? 0;
  const turboLvl = upgrades.turboBoiler ?? 0;
  const tireLvl = upgrades.studdedTires ?? 0;
  const blowerLvl = upgrades.heatedBlower ?? 0;
  const lampLvl = upgrades.alpineLamps ?? 0;

  const bladeDef = BLADE_STYLES.find((b) => b.id === rig.bladeStyle) ?? BLADE_STYLES[0];
  const speedTuneMult =
    rig.driveTune === 'sprint' ? 1.1 : rig.driveTune === 'torque' ? 0.95 : 1.0;
  const turnTuneMult =
    rig.driveTune === 'sprint' ? 1.14 : rig.driveTune === 'torque' ? 0.96 : 1.0;
  const punchTuneBonus = rig.driveTune === 'torque' ? 0.2 : 0;
  const turboCapTuneMult = rig.driveTune === 'sprint' ? 0.92 : 1.0;

  const gripGearBonus = rig.roofGear === 'salt-spreader' ? 1.15 : 1.0;
  const crawlGearBonus = rig.roofGear === 'alpine-rack' ? 0.05 : 0;
  const lampGearMult = rig.roofGear === 'strobe-bar' ? 1.2 : 1.0;

  return {
    bladeHalfWidth: 1.35 + bladeLvl * 0.28 + bladeDef.swathBonus * 0.5,
    maxSpeed: (17.8 + turboLvl * 1.1 + blowerLvl * 0.45) * speedTuneMult,
    accel: 34.0 + tireLvl * 2.5 + turboLvl * 1.8,
    turnSpeed: (3.1 + tireLvl * 0.25) * turnTuneMult,
    grip: (6.8 + tireLvl * 1.25) * gripGearBonus,
    turboCapacitySec: (2.8 + turboLvl * 0.65) * turboCapTuneMult,
    turboRechargeRate: 0.36 + turboLvl * 0.08,
    turboSpeedMult: 1.56 + turboLvl * 0.08,
    driftPunch: 1.0 + blowerLvl * 0.22 + bladeDef.driftPunchBonus + punchTuneBonus,
    deepDriftResistance: Math.max(
      0.16,
      0.5 - blowerLvl * 0.08 - crawlGearBonus - (rig.driveTune === 'torque' ? 0.06 : 0),
    ),
    lampIntensity: (1.15 + lampLvl * 0.55) * lampGearMult,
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
