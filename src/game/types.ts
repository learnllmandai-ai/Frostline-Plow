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
  stars: number;
  bestClearedPct: number;
}

export interface SaveData {
  snowBucks: number;
  unlockedStageIndex: number;
  upgrades: UpgradeLevels;
  stageRecords: Record<string, StageRecord>;
  muted: boolean;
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
  targetClearPct: number;
  snowDepthMultiplier: number;
  baseSnowfall: number;
  startTimeOfDay: number; // 0..1 (0.25 = dawn, 0.5 = noon, 0.75 = dusk, 0.0/1.0 = night)
  dayCycleSpeed: number; // full cycles per second
  hasIcePatches: boolean;
  spawn: { x: number; z: number; heading: number };
  roads: RoadSegment[];
  drifts: DriftPile[];
  cabins: CabinPlacement[];
  lamps: LampPlacement[];
  parTimeSec: number;
  rewardBonus: number;
}

export type TimePhaseLabel = 'Dawn' | 'Alpine Noon' | 'Golden Dusk' | 'Lantern Night';

export interface FloatingCallout {
  id: number;
  text: string;
  subtext?: string;
  screenX: number;
  screenY: number;
  color: string;
  age: number;
}

export interface HudSnapshot {
  stageIndex: number;
  stageName: string;
  stageSubtitle: string;
  clearedPct: number;
  targetPct: number;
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
  drivewaysCleared: number;
  drivewaysTotal: number;
  callouts: FloatingCallout[];
}

export interface StageResult {
  stageId: string;
  stageIndex: number;
  stageName: string;
  clearedPct: number;
  elapsedSec: number;
  shiftScore: number;
  baseEarnings: number;
  comboBonus: number;
  timeBonus: number;
  totalEarned: number;
  stars: number;
  isFinalStage: boolean;
  isCustom?: boolean;
}

export interface GeminiDispatchResponse {
  headline: string;
  bulletin: string;
  neighborRequest: string;
  tacticalTip: string;
}

export interface GeminiGarageAdviceResponse {
  recommendedUpgrade: UpgradeKey;
  title: string;
  reasoning: string;
}
