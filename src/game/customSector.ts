import {
  CabinPlacement,
  DriftPile,
  LampPlacement,
  RoadSegment,
  StageConfig,
} from './types';

export type CustomLayoutPattern = 'figureEight' | 'plaza' | 'switchback' | 'cloverleaf';
export type CustomTimePreset = 'dawn' | 'noon' | 'dusk' | 'night';

export interface CustomSectorDraft {
  name: string;
  pattern: CustomLayoutPattern;
  timePreset: CustomTimePreset;
  snowfallPct: number; // 20..95
  snowDepthMultiplier: number; // 0.75..1.65
  drivewayCount: number; // 2..5
  targetClearPct: number; // 45..85
  hasIcePatches: boolean;
}

export const CUSTOM_LAYOUT_OPTIONS: {
  id: CustomLayoutPattern;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'figureEight',
    label: 'Figure-Eight Village',
    subtitle: 'Cross-loop avenues with wide sweeping curves.',
  },
  {
    id: 'plaza',
    label: 'Lantern Plaza',
    subtitle: 'Grand central market square & radial side streets.',
  },
  {
    id: 'switchback',
    label: 'Switchback Ridge',
    subtitle: 'Serpentine alpine pass with crisp hairpin turns.',
  },
  {
    id: 'cloverleaf',
    label: 'Cloverleaf Perimeter',
    subtitle: 'Outer ring boulevard linked by diagonal shortcuts.',
  },
];

export const CUSTOM_TIME_OPTIONS: {
  id: CustomTimePreset;
  label: string;
  startTimeOfDay: number;
}[] = [
  { id: 'dawn', label: 'Dawn', startTimeOfDay: 0.27 },
  { id: 'noon', label: 'Alpine Noon', startTimeOfDay: 0.5 },
  { id: 'dusk', label: 'Golden Dusk', startTimeOfDay: 0.74 },
  { id: 'night', label: 'Lantern Night', startTimeOfDay: 0.94 },
];

export const CUSTOM_STARTER_PRESETS: {
  title: string;
  draft: CustomSectorDraft;
}[] = [
  {
    title: 'Figure-Eight Golden Dusk',
    draft: {
      name: 'Timbercross Dusk',
      pattern: 'figureEight',
      timePreset: 'dusk',
      snowfallPct: 48,
      snowDepthMultiplier: 1.15,
      drivewayCount: 3,
      targetClearPct: 68,
      hasIcePatches: false,
    },
  },
  {
    title: 'Midnight Blizzard Plaza',
    draft: {
      name: 'Lantern Blizzard Square',
      pattern: 'plaza',
      timePreset: 'night',
      snowfallPct: 86,
      snowDepthMultiplier: 1.45,
      drivewayCount: 4,
      targetClearPct: 72,
      hasIcePatches: true,
    },
  },
  {
    title: 'Crisp Morning Switchback',
    draft: {
      name: 'Highline Switchbacks',
      pattern: 'switchback',
      timePreset: 'dawn',
      snowfallPct: 35,
      snowDepthMultiplier: 1.25,
      drivewayCount: 4,
      targetClearPct: 65,
      hasIcePatches: true,
    },
  },
];

function distToSegment(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

export function buildCustomStageConfig(draft: CustomSectorDraft): StageConfig {
  const safeName = draft.name.trim() || 'Alpine Custom Sector';
  const roadW = 4.6;
  let spawn = { x: 0, z: 16, heading: Math.PI };
  let roads: RoadSegment[] = [];
  let candidateDriveways: RoadSegment[] = [];

  if (draft.pattern === 'figureEight') {
    spawn = { x: 0, z: 16.5, heading: Math.PI };
    roads = [
      { x1: -17, z1: 16.5, x2: 17, z2: 16.5, width: roadW },
      { x1: 17, z1: 16.5, x2: 17, z2: 0, width: roadW },
      { x1: 17, z1: 0, x2: -17, z2: 0, width: roadW },
      { x1: -17, z1: 0, x2: -17, z2: -16.5, width: roadW },
      { x1: -17, z1: -16.5, x2: 17, z2: -16.5, width: roadW },
      { x1: 17, z1: -16.5, x2: 17, z2: 0, width: roadW },
      { x1: -17, z1: 0, x2: -17, z2: 16.5, width: roadW },
      { x1: 0, z1: -16.5, x2: 0, z2: 16.5, width: 4.3 },
    ];
    candidateDriveways = [
      { x1: -17, z1: 9, x2: -9, z2: 9, width: 3.5, isDriveway: true, label: 'Baker Cabin' },
      { x1: 17, z1: -9, x2: 9, z2: -9, width: 3.5, isDriveway: true, label: 'Sawmill Shed' },
      { x1: -17, z1: -9, x2: -9, z2: -9, width: 3.5, isDriveway: true, label: 'Clocktower' },
      { x1: 17, z1: 9, x2: 9, z2: 9, width: 3.5, isDriveway: true, label: 'Hearth Inn' },
      { x1: 0, z1: -16.5, x2: -8, z2: -21, width: 3.5, isDriveway: true, label: 'North Look' },
    ];
  } else if (draft.pattern === 'plaza') {
    spawn = { x: -18, z: 15, heading: Math.PI * 0.5 };
    roads = [
      { x1: -7.5, z1: 0, x2: 7.5, z2: 0, width: 9.4 },
      { x1: -19, z1: 0, x2: 19, z2: 0, width: roadW },
      { x1: 0, z1: -19, x2: 0, z2: 19, width: roadW },
      { x1: -18, z1: 15, x2: 18, z2: 15, width: roadW },
      { x1: -18, z1: 0, x2: -18, z2: 15, width: roadW },
      { x1: 18, z1: 0, x2: 18, z2: 15, width: roadW },
    ];
    candidateDriveways = [
      { x1: -12, z1: 0, x2: -12, z2: -13, width: 3.6, isDriveway: true, label: 'Market Bakery' },
      { x1: 12, z1: 0, x2: 12, z2: -13, width: 3.6, isDriveway: true, label: 'Cocoa Café' },
      { x1: 0, z1: -19, x2: -10, z2: -19, width: 3.5, isDriveway: true, label: 'Town Hall' },
      { x1: 0, z1: -19, x2: 10, z2: -19, width: 3.5, isDriveway: true, label: 'Post Depot' },
      { x1: 0, z1: 15, x2: 0, z2: 21, width: 3.5, isDriveway: true, label: 'South Gate' },
    ];
  } else if (draft.pattern === 'switchback') {
    spawn = { x: -19, z: 18, heading: Math.PI * 0.5 };
    roads = [
      { x1: -19, z1: 18, x2: 18, z2: 18, width: roadW },
      { x1: 18, z1: 18, x2: 18, z2: 5, width: roadW },
      { x1: 18, z1: 5, x2: -18, z2: 5, width: roadW },
      { x1: -18, z1: 5, x2: -18, z2: -7, width: roadW },
      { x1: -18, z1: -7, x2: 18, z2: -7, width: roadW },
      { x1: 18, z1: -7, x2: 18, z2: -18, width: roadW },
      { x1: 18, z1: -18, x2: -17, z2: -18, width: roadW },
    ];
    candidateDriveways = [
      { x1: 0, z1: 18, x2: 0, z2: 11.5, width: 3.5, isDriveway: true, label: 'Pine Chalet' },
      { x1: 0, z1: -7, x2: 0, z2: -13, width: 3.5, isDriveway: true, label: 'Summit Lodge' },
      { x1: -18, z1: -7, x2: -18, z2: -15.5, width: 3.6, isDriveway: true, label: 'Lift Station' },
      { x1: -10, z1: 5, x2: -10, z2: 11.5, width: 3.5, isDriveway: true, label: 'Ranger Post' },
      { x1: 10, z1: -18, x2: 10, z2: -12, width: 3.5, isDriveway: true, label: 'Lookout' },
    ];
  } else {
    // cloverleaf
    spawn = { x: 0, z: 19, heading: Math.PI };
    roads = [
      { x1: -18.5, z1: 18.5, x2: 18.5, z2: 18.5, width: roadW },
      { x1: 18.5, z1: 18.5, x2: 18.5, z2: -18.5, width: roadW },
      { x1: 18.5, z1: -18.5, x2: -18.5, z2: -18.5, width: roadW },
      { x1: -18.5, z1: -18.5, x2: -18.5, z2: 18.5, width: roadW },
      { x1: -18.5, z1: 0, x2: 0, z2: -18.5, width: 4.3 },
      { x1: 0, z1: -18.5, x2: 18.5, z2: 0, width: 4.3 },
      { x1: 18.5, z1: 0, x2: 0, z2: 18.5, width: 4.3 },
      { x1: 0, z1: 18.5, x2: -18.5, z2: 0, width: 4.3 },
      { x1: -5, z1: 0, x2: 5, z2: 0, width: 7.8 },
    ];
    candidateDriveways = [
      { x1: -18.5, z1: 9.5, x2: -11, z2: 9.5, width: 3.5, isDriveway: true, label: 'West Hearth' },
      { x1: 18.5, z1: -9.5, x2: 11, z2: -9.5, width: 3.5, isDriveway: true, label: 'East Spire' },
      { x1: 0, z1: -18.5, x2: 0, z2: -10.5, width: 3.5, isDriveway: true, label: 'Frost Chapel' },
      { x1: 18.5, z1: 9.5, x2: 11, z2: 9.5, width: 3.5, isDriveway: true, label: 'Alpine Guild' },
      { x1: -18.5, z1: -9.5, x2: -11, z2: -9.5, width: 3.5, isDriveway: true, label: 'Ski Garage' },
    ];
  }

  const driveways = candidateDriveways.slice(0, Math.max(2, Math.min(5, draft.drivewayCount)));
  const allRoads = [...roads, ...driveways];

  // Place drifts along main corridors away from truck spawn
  const drifts: DriftPile[] = [];
  for (let i = 0; i < Math.min(8, roads.length); i++) {
    const seg = roads[i];
    const t = 0.28 + ((i * 0.23) % 0.45);
    const dx = seg.x1 + (seg.x2 - seg.x1) * t;
    const dz = seg.z1 + (seg.z2 - seg.z1) * t;
    if (Math.hypot(dx - spawn.x, dz - spawn.z) < 5.5) continue;
    drifts.push({
      x: Number(dx.toFixed(2)),
      z: Number(dz.toFixed(2)),
      radius: Number((2.3 + (draft.snowDepthMultiplier - 0.75) * 1.1).toFixed(2)),
      height: Number((0.75 + (draft.snowDepthMultiplier - 0.75) * 0.75).toFixed(2)),
    });
  }

  const candidateCabins: CabinPlacement[] = [
    { x: -24, z: 11.5, rotationY: Math.PI * 0.5, variant: 0, scale: 1.06 },
    { x: 24, z: -11.5, rotationY: -Math.PI * 0.5, variant: 1, scale: 1.08 },
    { x: -24, z: -11.5, rotationY: Math.PI * 0.5, variant: 2, scale: 1.04 },
    { x: 24, z: 11.5, rotationY: -Math.PI * 0.5, variant: 0, scale: 1.04 },
    { x: -7.5, z: -24, rotationY: 0, variant: 1, scale: 1.05 },
    { x: 7.5, z: -24, rotationY: 0, variant: 2, scale: 1.05 },
    { x: -13, z: 24, rotationY: Math.PI, variant: 2, scale: 1.02 },
    { x: 13, z: 24, rotationY: Math.PI, variant: 0, scale: 1.02 },
    { x: -6.5, z: 9.5, rotationY: Math.PI, variant: 0, scale: 0.96 },
    { x: 6.5, z: -9.5, rotationY: 0, variant: 1, scale: 0.98 },
  ];

  const cabins = candidateCabins
    .filter((c) =>
      allRoads.every(
        (r) => distToSegment(c.x, c.z, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 3.1,
      ),
    )
    .slice(0, 6);

  const candidateLamps: LampPlacement[] = [
    { x: -12, z: 12, rotationY: 0 },
    { x: 12, z: 12, rotationY: 0 },
    { x: -12, z: -12, rotationY: 0 },
    { x: 12, z: -12, rotationY: 0 },
    { x: -21.5, z: 0, rotationY: Math.PI * 0.5 },
    { x: 21.5, z: 0, rotationY: -Math.PI * 0.5 },
    { x: 0, z: 21.5, rotationY: Math.PI },
    { x: 0, z: -21.5, rotationY: 0 },
  ];

  const lamps = candidateLamps
    .filter((l) =>
      allRoads.every(
        (r) => distToSegment(l.x, l.z, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 1.2,
      ),
    )
    .slice(0, 6);

  const timeMeta =
    CUSTOM_TIME_OPTIONS.find((t) => t.id === draft.timePreset) ?? CUSTOM_TIME_OPTIONS[2];
  const layoutMeta =
    CUSTOM_LAYOUT_OPTIONS.find((l) => l.id === draft.pattern) ?? CUSTOM_LAYOUT_OPTIONS[0];

  return {
    id: `custom-${Date.now()}`,
    index: 0,
    name: safeName,
    subtitle: `${layoutMeta.label} · ${timeMeta.label} · ${
      draft.hasIcePatches ? 'Black Ice' : 'Clean Grip'
    }`,
    targetClearPct: Math.max(45, Math.min(85, Math.round(draft.targetClearPct))),
    snowDepthMultiplier: Number(draft.snowDepthMultiplier.toFixed(2)),
    baseSnowfall: Number((draft.snowfallPct / 100).toFixed(2)),
    startTimeOfDay: timeMeta.startTimeOfDay,
    dayCycleSpeed: 0.0022,
    hasIcePatches: draft.hasIcePatches,
    spawn,
    roads: allRoads,
    drifts,
    cabins,
    lamps,
    parTimeSec: Math.round(70 + draft.targetClearPct * 0.45 + draft.snowDepthMultiplier * 18),
    timeLimitSec:
      Math.round((135 + draft.targetClearPct * 0.9 + draft.snowDepthMultiplier * 22) / 5) * 5,
    rewardBonus: Math.round(130 + draft.targetClearPct * 1.4 + (draft.hasIcePatches ? 40 : 0)),
  };
}
