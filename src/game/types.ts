export type GameScreen =
  | 'onboarding'
  | 'title'
  | 'playing'
  | 'paused'
  | 'stageComplete'
  | 'garage';

export type UpgradeKey =
  | 'bladeWidth'
  | 'turboBoiler'
  | 'studdedTires'
  | 'heatedBlower'
  | 'alpineLamps';

export type UpgradeLevels = Record<UpgradeKey, number>;

export interface UpgradeDef {
  key: UpgradeKey;
  name: string;
  tagline: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  statLabel: (level: number) => string;
}

export interface StageRecord {
  bestScore: number;
  bestTimeSec: number;
  bestTimeMs?: number;
  stars: number;
  bestClearedPct: number;
}

export type ThemeMode = 'dark' | 'light';
export type EngineVolumeMode = 'quiet' | 'balanced' | 'roar';
export type SnowfallMode = 'flurry' | 'normal' | 'blizzard';
export type CameraZoomMode = 'close' | 'standard' | 'wide';
export type CameraViewMode = 'normal' | 'inside' | 'chase' | 'side' | 'topdown';
export type TrailMode = 'off' | 'standard' | 'long';
export type SteeringMode = 'relaxed' | 'balanced' | 'sharp';
export type SpeedUnit = 'kmh' | 'mph';

export type BladeStyleId = 'v-blade' | 'dozer-wing' | 'aurora-scoop';
export type RoofGearId = 'none' | 'strobe-bar' | 'alpine-rack' | 'salt-spreader';
export type UnderglowId = 'off' | 'aurora-teal' | 'hearth-amber' | 'alpine-cyan';
export type DriveTuneId = 'balanced' | 'torque' | 'sprint';

export interface RigCustomization {
  bladeStyle: BladeStyleId;
  roofGear: RoofGearId;
  underglow: UnderglowId;
  driveTune: DriveTuneId;
}

export type PaintLiveryId =
  | 'hearth-gold'
  | 'aurora-teal'
  | 'alpine-cyan'
  | 'crimson-rescue'
  | 'glacier-pearl'
  | 'starlight-violet'
  | 'pine-emerald';

export interface PaintLiveryDef {
  id: PaintLiveryId;
  name: string;
  bodyHex: string;
  accentHex: string;
  metalness: number;
  roughness: number;
}

export type CrateRewardKind = 'bucks' | 'upgrade' | 'paint';

export interface CrateReward {
  levelNumber: number;
  kind: CrateRewardKind;
  title: string;
  description: string;
  bonusBucks: number;
  upgradeKey?: UpgradeKey;
  upgradeName?: string;
  paintId?: PaintLiveryId;
  paintName?: string;
  paintHex?: string;
  alreadyClaimed?: boolean;
}

export interface RadioTrackDef {
  id: string;
  title: string;
  stationName: string;
  frequency: string;
  bpm: number;
  vibe: string;
  chords: number[][];
  bassline: number[];
  arpNotes: number[];
  cutoffHz: number;
}

export interface GameSettings {
  theme: ThemeMode;
  engineVroom: EngineVolumeMode;
  autoCycleTime: boolean;
  snowfall: SnowfallMode;
  cameraZoom: CameraZoomMode;
  cameraView: CameraViewMode;
  bladeTrail: TrailMode;
  steering: SteeringMode;
  speedUnit: SpeedUnit;
  showCallouts: boolean;
  radioEnabled: boolean;
  radioTrackIndex: number;
}

export type LeaderboardRegion = 'NA' | 'EU' | 'APAC' | 'LATAM' | 'MEA';
export type LeaderboardScope = 'GLOBAL' | LeaderboardRegion;

export interface LeaderboardEntryRecord {
  id: string;
  levelIndex: number;
  levelName: string;
  region: LeaderboardRegion;
  driverName: string;
  driverUid?: string;
  isSignedIn: boolean;
  clearTimeMs: number;
  shiftScore: number;
  clearedPct: number;
  stars: number;
  paintId: PaintLiveryId;
  updatedAtMs: number;
}

export interface SaveData {
  snowBucks: number;
  unlockedStageIndex: number;
  upgrades: UpgradeLevels;
  stageRecords: Record<string, StageRecord>;
  muted: boolean;
  unlockedPaints: PaintLiveryId[];
  selectedPaint: PaintLiveryId;
  unlockedBladeStyles: BladeStyleId[];
  selectedBladeStyle: BladeStyleId;
  unlockedRoofGears: RoofGearId[];
  selectedRoofGear: RoofGearId;
  unlockedUnderglows: UnderglowId[];
  selectedUnderglow: UnderglowId;
  driveTune: DriveTuneId;
  claimedCrateLevels: number[];
  region: LeaderboardRegion;
  settings: GameSettings;
}

export interface RoadSegment {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  isDriveway?: boolean;
  label?: string;
}

export interface CityStop {
  id: string;
  name: string;
  districtTag: string;
  x: number;
  z: number;
  faceAngle: number;
}

export interface DriftPile {
  x: number;
  z: number;
  radius: number;
  height: number;
}

export interface CabinPlacement {
  x: number;
  z: number;
  rotationY: number;
  variant: 0 | 1 | 2;
  scale?: number;
}

export interface LampPlacement {
  x: number;
  z: number;
  rotationY: number;
}

export interface StageConfig {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  requiredFares: number;
  targetClearPct: number;
  snowDepthMultiplier: number;
  baseSnowfall: number;
  startTimeOfDay: number; // 0..1 (0.25 = dawn, 0.5 = noon, 0.75 = dusk, 0.0/1.0 = night)
  dayCycleSpeed: number; // full cycles per second
  hasIcePatches: boolean; // coastal rain slicks / wet tarmac
  spawn: { x: number; z: number; heading: number };
  roads: RoadSegment[];
  stops: CityStop[];
  drifts: DriftPile[]; // kept as wet-puddle slick zones on roads
  cabins: CabinPlacement[];
  lamps: LampPlacement[];
  parTimeSec: number;
  timeLimitSec: number;
  rewardBonus: number;
}

export type TimePhaseLabel = 'Miami Dawn' | 'Vice Noon' | 'Neon Dusk' | 'Vice Night';

export interface FloatingCallout {
  id: number;
  text: string;
  subtext?: string;
  screenX: number;
  screenY: number;
  color: string;
  age: number;
}

export interface PassengerFareOffer {
  id: string;
  passengerName: string;
  passengerCount: number;
  passengerNames: string[];
  groupColors: string[];
  avatarColor: string;
  pickupStopName: string;
  destinationStopName: string;
  destinationTag: string;
  distanceMeters: number;
  estimatedFare: number;
  vibeNote: string;
  canInviteNow: boolean;
}

export interface ActiveTripHud {
  passengerName: string;
  passengerCount: number;
  passengerNames: string[];
  groupColors: string[];
  pickupStopName: string;
  destinationStopName: string;
  destinationTag: string;
  distanceMeters: number;
  currentFare: number;
  tipBonus: number;
  vipSatisfactionPct: number;
  inDropoffZone: boolean;
  needsSlowDown: boolean;
}

export interface MiniMapBeacon {
  x: number;
  z: number;
  kind: 'pickup' | 'dropoff' | 'police' | 'station';
  label: string;
}

export interface MiniMapState {
  playerX: number;
  playerZ: number;
  playerHeading: number;
  roads: RoadSegment[];
  beacons: MiniMapBeacon[];
}

export interface HudSnapshot {
  stageIndex: number;
  stageName: string;
  stageSubtitle: string;
  clearedPct: number;
  targetPct: number;
  faresCompleted: number;
  faresTarget: number;
  snowBucks: number;
  shiftEarnings: number;
  shiftScore: number;
  comboMultiplier: number;
  comboTimerRatio: number; // 0..1
  turboMeter: number; // 0..1
  isBoosting: boolean;
  isDrifting: boolean;
  speedKmh: number;
  timeOfDay: number; // 0..1
  timePhase: TimePhaseLabel;
  snowfallIntensity: number; // 0..1
  elapsedSec: number;
  levelTimeLimitSec: number;
  levelRemainingSec: number;
  drivewaysCleared: number;
  drivewaysTotal: number;
  nearbyFareOffer: PassengerFareOffer | null;
  activeTrip: ActiveTripHud | null;
  policeCallRemainingSec: number | null;
  policeChaseActive: boolean;
  policeChaseRemainingSec: number | null;
  policeStandingDown: boolean;
  policeDistanceMeters: number | null;
  miniMap: MiniMapState;
  cameraView: CameraViewMode;
  radioEnabled: boolean;
  radioTrackIndex: number;
  radioStationLabel: string;
  radioTrackTitle: string;
  djAnnouncement: string | null;
  callouts: FloatingCallout[];
}

export interface StageResult {
  stageId: string;
  stageIndex: number;
  stageName: string;
  clearedPct: number;
  faresCompleted: number;
  faresTarget: number;
  avgVipRatingPct: number;
  elapsedSec: number;
  clearTimeMs: number;
  shiftScore: number;
  baseEarnings: number;
  comboBonus: number;
  timeBonus: number;
  totalEarned: number;
  stars: number;
  isFinalStage: boolean;
  isCustom?: boolean;
  crateReward?: CrateReward;
}

export interface GeminiGarageAdviceResponse {
  recommendedUpgrade: UpgradeKey;
  title: string;
  reasoning: string;
}
