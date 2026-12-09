import {
  BladeStyleId,
  CameraViewMode,
  CrateReward,
  DriveTuneId,
  GameSettings,
  LeaderboardRegion,
  PaintLiveryDef,
  PaintLiveryId,
  RadioTrackDef,
  RigCustomization,
  RoofGearId,
  SaveData,
  UnderglowId,
  UpgradeDef,
  UpgradeKey,
  UpgradeLevels,
} from './types';

export const SYNTHWAVE_RADIO_TRACKS: RadioTrackDef[] = [
  {
    id: 'ocean-tape',
    title: 'Ocean Drive Tape 86',
    stationName: 'Vice Wave FM',
    frequency: '98.5 FM',
    bpm: 86,
    vibe: 'Warm Sunset Pad & Slow Bass',
    chords: [
      [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
      [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
      [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
      [196.0, 246.94, 293.66, 329.63, 440.0], // G6sus4
    ],
    bassline: [65.41, 55.0, 43.65, 49.0],
    arpNotes: [523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 493.88],
    cutoffHz: 760,
  },
  {
    id: 'neon-palms',
    title: 'Midnight Palms VHS',
    stationName: 'Vice Wave FM',
    frequency: '101.3 FM',
    bpm: 94,
    vibe: 'Dreamy Outrun Synth & Arp',
    chords: [
      [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
      [174.61, 220.0, 261.63, 349.23, 440.0], // Fmaj7
      [130.81, 196.0, 246.94, 329.63, 392.0], // Cmaj7
      [164.81, 246.94, 293.66, 392.0, 493.88], // Em7
    ],
    bassline: [55.0, 43.65, 65.41, 41.2],
    arpNotes: [440.0, 523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 523.25],
    cutoffHz: 920,
  },
  {
    id: 'starfish-rain',
    title: 'Starfish Causeway Mist',
    stationName: 'Leonida Chill',
    frequency: '104.7 FM',
    bpm: 78,
    vibe: 'Hazy Cassette Rhodes & Sub',
    chords: [
      [146.83, 220.0, 261.63, 329.63, 392.0], // Dm9
      [196.0, 246.94, 293.66, 349.23, 440.0], // G13
      [261.63, 311.13, 392.0, 466.16, 587.33], // Cm9
      [233.08, 293.66, 349.23, 440.0, 523.25], // Bbmaj9
    ],
    bassline: [73.42, 49.0, 65.41, 58.27],
    arpNotes: [587.33, 659.25, 783.99, 880.0, 659.25, 587.33, 523.25, 440.0],
    cutoffHz: 620,
  },
  {
    id: 'citadel-horizon',
    title: 'Citadel Night Express',
    stationName: 'Metro Synth',
    frequency: '107.9 FM',
    bpm: 102,
    vibe: 'Pulsing Coastal Cruise Groove',
    chords: [
      [164.81, 246.94, 293.66, 392.0, 493.88], // Em9
      [130.81, 196.0, 246.94, 329.63, 392.0], // Cmaj7
      [146.83, 220.0, 293.66, 349.23, 440.0], // Dm7
      [246.94, 293.66, 369.99, 440.0, 587.33], // Bm7
    ],
    bassline: [41.2, 65.41, 73.42, 61.74],
    arpNotes: [659.25, 783.99, 987.77, 1174.66, 987.77, 783.99, 659.25, 587.33],
    cutoffHz: 1040,
  },
];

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
    description: 'Elevated isometric view over neon boulevards and bus curb bays.',
  },
  {
    id: 'inside',
    label: 'Inside Bus Deck',
    shortLabel: 'Inside Cab',
    description: 'First-person transit bus driver seat with roof, mirror, farebox & synth radio.',
  },
  {
    id: 'chase',
    label: 'Back View',
    shortLabel: 'Back View',
    description: 'Classic GTA-style wide chase camera trailing behind your transit bus.',
  },
  {
    id: 'side',
    label: 'Quarter Hero',
    shortLabel: 'Quarter',
    description: 'Cinematic rear-quarter angle showing city skyscrapers, palms, and coach drift.',
  },
  {
    id: 'topdown',
    label: 'Overhead Drone',
    shortLabel: 'Overhead',
    description: 'High bird’s-eye metropolis view to spot distant routes and shortcuts.',
  },
];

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
    name: 'Vice Cab Yellow',
    bodyHex: '#f59e0b',
    accentHex: '#fef3c7',
    metalness: 0.28,
    roughness: 0.3,
  },
  {
    id: 'aurora-teal',
    name: 'Ocean Drive Teal',
    bodyHex: '#14b8a6',
    accentHex: '#99f6e4',
    metalness: 0.4,
    roughness: 0.24,
  },
  {
    id: 'alpine-cyan',
    name: 'Leonida Cyan',
    bodyHex: '#0ea5e9',
    accentHex: '#bae6fd',
    metalness: 0.38,
    roughness: 0.24,
  },
  {
    id: 'crimson-rescue',
    name: 'Sunset Flamingo',
    bodyHex: '#e11d48',
    accentHex: '#fecdd3',
    metalness: 0.34,
    roughness: 0.26,
  },
  {
    id: 'glacier-pearl',
    name: 'Starfish Pearl',
    bodyHex: '#e2e8f0',
    accentHex: '#38bdf8',
    metalness: 0.48,
    roughness: 0.18,
  },
  {
    id: 'starlight-violet',
    name: 'Neon Club Violet',
    bodyHex: '#7c3aed',
    accentHex: '#ddd6fe',
    metalness: 0.45,
    roughness: 0.22,
  },
  {
    id: 'pine-emerald',
    name: 'Palm Mint Emerald',
    bodyHex: '#10b981',
    accentHex: '#a7f3d0',
    metalness: 0.36,
    roughness: 0.26,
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
    name: 'Classic Transit Bumper',
    tagline: 'Heavy-duty coastal coach steel bumper with twin chrome guards.',
    cost: 0,
    bonusLabel: 'Standard Curb Clearance',
    swathBonus: 0,
    driftPunchBonus: 0,
  },
  {
    id: 'dozer-wing',
    name: 'Aero Coach Splitter',
    tagline: 'Lowered front air dam that sharpens high-speed boulevard cornering.',
    cost: 140,
    bonusLabel: '+8% Cornering Bite & Wide Boarding',
    swathBonus: 0.35,
    driftPunchBonus: 0.08,
  },
  {
    id: 'aurora-scoop',
    name: 'Armored Express Cowcatcher',
    tagline: 'Reinforced transit push frame shielding passenger tips from bumps.',
    cost: 260,
    bonusLabel: '+15% Bump Protection & +10% Tip',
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
    name: 'Classic LED Route Header',
    tagline: 'Illuminated VICE TRANSIT brow & dual rooftop climate pods.',
    cost: 0,
    bonusLabel: 'Baseline Boarding Range',
  },
  {
    id: 'strobe-bar',
    name: 'Neon Express Lightbar',
    tagline: 'Wide cyan-amber transit strobe array with long-range night beams.',
    cost: 110,
    bonusLabel: '+20% Headlight Reach',
  },
  {
    id: 'alpine-rack',
    name: 'Beach Surf & Luggage Rack',
    tagline: 'Coastal tourist roof carrier strapped with twin pastel surfboards.',
    cost: 180,
    bonusLabel: '+12% Tourist Tip Bonus',
  },
  {
    id: 'salt-spreader',
    name: 'GT Bus Spoiler & Whip Antenna',
    tagline: 'Rear coach aero wing & dispatch whip antenna for wet-road stability.',
    cost: 250,
    bonusLabel: '+15% Wet-Road Grip',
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
  { id: 'aurora-teal', name: 'Vice Neon Teal LED', cost: 95, hex: '#2dd4bf' },
  { id: 'hearth-amber', name: 'Sunset Gold LED', cost: 95, hex: '#f59e0b' },
  { id: 'alpine-cyan', name: 'Miami Cyan LED', cost: 120, hex: '#38bdf8' },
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
    name: 'Metro Cruiser Spec',
    tagline: 'Smooth boulevard acceleration, predictable coach drifts, and steady VIP comfort.',
    statSummary: '100% Speed · 100% Grip',
  },
  {
    id: 'torque',
    name: 'Air-Ride Luxury Spec',
    tagline: 'Planted air suspension that cushions bumps and boosts rider tip retention.',
    statSummary: '+20% Bump Cushion · -5% Top Speed',
  },
  {
    id: 'sprint',
    name: 'Midnight Express Spec',
    tagline: 'Tall highway gears and snappy turn-in built for setting Global Top 10 bus times.',
    statSummary: '+10% Speed & Turn · +8% Nitro Burn',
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
    name: 'Wide Boarding Doors',
    tagline: 'Expands bus stop boarding radius & smooths curbside passenger drop-offs.',
    maxLevel: 4,
    baseCost: 85,
    costMultiplier: 1.65,
    statLabel: (lvl) => `${(6.8 + lvl * 1.0).toFixed(1)}m Zone`,
  },
  {
    key: 'turboBoiler',
    name: 'Twin Coach Nitro',
    tagline: 'Expands nitro tank capacity and supercharges highway boost recharge.',
    maxLevel: 4,
    baseCost: 90,
    costMultiplier: 1.65,
    statLabel: (lvl) => `+${lvl * 25}% Nitro`,
  },
  {
    key: 'studdedTires',
    name: 'Wide Transit Radials',
    tagline: 'Sharpens heavy-coach cornering snap, drift recovery, and rain bite.',
    maxLevel: 4,
    baseCost: 75,
    costMultiplier: 1.6,
    statLabel: (lvl) => `${100 + lvl * 18}% Grip`,
  },
  {
    key: 'heatedBlower',
    name: 'Digital Farebox & Air Ride',
    tagline: 'Boosts base ticket fare multiplier, express tips & suspension damping.',
    maxLevel: 4,
    baseCost: 110,
    costMultiplier: 1.7,
    statLabel: (lvl) => `+${lvl * 20}% Fare Pay`,
  },
  {
    key: 'alpineLamps',
    name: 'HID Coach Headlights',
    tagline: 'Brightens wide bus beams & illuminated route sign for Vice nights.',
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
  cameraView: 'chase',
  bladeTrail: 'standard',
  steering: 'balanced',
  speedUnit: 'mph',
  showCallouts: true,
  radioEnabled: true,
  radioTrackIndex: 0,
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
      rawSettings.cameraView === 'normal' ||
      rawSettings.cameraView === 'inside' ||
      rawSettings.cameraView === 'chase' ||
      rawSettings.cameraView === 'side' ||
      rawSettings.cameraView === 'topdown'
        ? rawSettings.cameraView
        : 'chase';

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
        speedUnit: rawSettings.speedUnit === 'kmh' ? 'kmh' : 'mph',
        showCallouts: rawSettings.showCallouts !== false,
        radioEnabled: rawSettings.radioEnabled !== false,
        radioTrackIndex:
          typeof rawSettings.radioTrackIndex === 'number' && Number.isFinite(rawSettings.radioTrackIndex)
            ? ((Math.floor(rawSettings.radioTrackIndex) % SYNTHWAVE_RADIO_TRACKS.length) +
                SYNTHWAVE_RADIO_TRACKS.length) %
              SYNTHWAVE_RADIO_TRACKS.length
            : 0,
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function createGuestSessionSave(): SaveData {
  const fresh = createDefaultSave();
  try {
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
        speedUnit: prefs.speedUnit === 'kmh' ? 'kmh' : 'mph',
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
  hailRadius: number;
  fareMultiplier: number;
  bumpResistance: number;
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
  const hailLvl = upgrades.bladeWidth ?? 0;
  const turboLvl = upgrades.turboBoiler ?? 0;
  const tireLvl = upgrades.studdedTires ?? 0;
  const meterLvl = upgrades.heatedBlower ?? 0;
  const lampLvl = upgrades.alpineLamps ?? 0;

  const bumperDef = BLADE_STYLES.find((b) => b.id === rig.bladeStyle) ?? BLADE_STYLES[0];
  const speedTuneMult =
    rig.driveTune === 'sprint' ? 1.1 : rig.driveTune === 'torque' ? 0.95 : 1.0;
  const turnTuneMult =
    rig.driveTune === 'sprint' ? 1.14 : rig.driveTune === 'torque' ? 0.96 : 1.0;
  const cushionTuneBonus = rig.driveTune === 'torque' ? 0.2 : 0;
  const turboCapTuneMult = rig.driveTune === 'sprint' ? 0.92 : 1.0;

  const gripGearBonus = rig.roofGear === 'salt-spreader' ? 1.15 : 1.0;
  const touristTipGearBonus = rig.roofGear === 'alpine-rack' ? 0.12 : 0;
  const lampGearMult = rig.roofGear === 'strobe-bar' ? 1.2 : 1.0;

  return {
    bladeHalfWidth: 1.35 + hailLvl * 0.14 + bumperDef.swathBonus * 0.2,
    hailRadius: 6.8 + hailLvl * 1.0 + bumperDef.swathBonus * 1.2,
    fareMultiplier: 1.0 + meterLvl * 0.2 + touristTipGearBonus + (rig.bladeStyle === 'aurora-scoop' ? 0.1 : 0),
    bumpResistance: Math.min(0.65, meterLvl * 0.08 + cushionTuneBonus + bumperDef.driftPunchBonus),
    maxSpeed: (32.5 + turboLvl * 2.1 + meterLvl * 0.65) * speedTuneMult,
    accel: 20.5 + tireLvl * 1.5 + turboLvl * 1.2,
    turnSpeed: (2.85 + tireLvl * 0.24) * turnTuneMult,
    grip: (6.8 + tireLvl * 1.25) * gripGearBonus,
    turboCapacitySec: (3.2 + turboLvl * 0.75) * turboCapTuneMult,
    turboRechargeRate: 0.42 + turboLvl * 0.09,
    turboSpeedMult: 1.54 + turboLvl * 0.08,
    driftPunch: 1.0 + meterLvl * 0.2 + bumperDef.driftPunchBonus + cushionTuneBonus,
    deepDriftResistance: 0.15,
    lampIntensity: (1.35 + lampLvl * 0.6) * lampGearMult,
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
      title: 'Repeat Fare Tip Jar',
      description: `Mystery crate for District ${levelNumber} was already opened — regular riders slipped you extra Vice Cash!`,
      bonusBucks: 40 + levelNumber * 5,
      alreadyClaimed: true,
    };
  }

  const paintId = PAINT_UNLOCK_SCHEDULE[levelNumber];
  if (paintId && !unlockedPaints.includes(paintId)) {
    const paint = getPaintLivery(paintId);
    return {
      levelNumber,
      kind: 'paint',
      title: `${paint.name} Cab Paint Unlocked!`,
      description: `VIP riders sponsored a metallic clearcoat ${paint.name} taxi finish plus bonus Vice Cash.`,
      bonusBucks: 70 + levelNumber * 8,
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
        description: `Otto dropped a complimentary ${candidate.name} upgrade crate at the cab stand plus Vice Cash!`,
        bonusBucks: 65 + levelNumber * 7,
        upgradeKey: candidate.key,
        upgradeName: candidate.name,
      };
    }
  }

  const chestTitles = [
    'Ocean Drive VIP Tip Box',
    'Starfish Pier Dispatch Bonus',
    'Neon Club Midnight Gratuity',
    'Leonida Marina Gold Stash',
    'Vice Citadel Executive Vault',
  ];
  const title =
    levelNumber === TOTAL_CAMPAIGN_LEVELS
      ? 'Grand Leonida Cab Champion Vault'
      : chestTitles[levelNumber % chestTitles.length];
  const bonusBucks = 90 + levelNumber * 15;

  return {
    levelNumber,
    kind: 'bucks',
    title,
    description: `District ${levelNumber} dispatch crate popped open with $${bonusBucks} bonus Vice Cash!`,
    bonusBucks,
  };
}
