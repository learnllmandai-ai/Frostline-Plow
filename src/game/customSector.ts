import {
  CabinPlacement,
  CityStop,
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
  snowfallPct: number;
  snowDepthMultiplier: number;
  drivewayCount: number;
  targetClearPct: number;
  hasIcePatches: boolean;
}

export const CUSTOM_LAYOUT_OPTIONS: {
  id: CustomLayoutPattern;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'figureEight',
    label: 'Vice Figure-Eight',
    subtitle: 'Twin mega-loops with wide multi-lane coastal avenues.',
  },
  {
    id: 'plaza',
    label: 'Neon Downtown Plaza',
    subtitle: 'Central skyscraper square with cross-town express boulevards.',
  },
  {
    id: 'switchback',
    label: 'Causeway Switchbacks',
    subtitle: 'Serpentine oceanfront strip with high-speed coach sweeps.',
  },
  {
    id: 'cloverleaf',
    label: 'Star Island Perimeter',
    subtitle: 'Outer beachfront highway ring linked by diagonal arteries.',
  },
];

export const CUSTOM_TIME_OPTIONS: {
  id: CustomTimePreset;
  label: string;
  startTimeOfDay: number;
}[] = [
  { id: 'dawn', label: 'Miami Dawn', startTimeOfDay: 0.28 },
  { id: 'noon', label: 'Vice Noon', startTimeOfDay: 0.5 },
  { id: 'dusk', label: 'Neon Dusk', startTimeOfDay: 0.74 },
  { id: 'night', label: 'Vice Night', startTimeOfDay: 0.94 },
];

export const CUSTOM_STARTER_PRESETS: {
  title: string;
  draft: CustomSectorDraft;
}[] = [
  {
    title: 'Ocean Drive Sunset Express',
    draft: {
      name: 'Ocean Sunset Strip',
      pattern: 'figureEight',
      timePreset: 'dusk',
      snowfallPct: 25,
      snowDepthMultiplier: 1.15,
      drivewayCount: 4,
      targetClearPct: 100,
      hasIcePatches: false,
    },
  },
  {
    title: 'Midnight Neon Monsoon',
    draft: {
      name: 'Midnight Neon Plaza',
      pattern: 'plaza',
      timePreset: 'night',
      snowfallPct: 85,
      snowDepthMultiplier: 1.45,
      drivewayCount: 5,
      targetClearPct: 100,
      hasIcePatches: true,
    },
  },
  {
    title: 'Morning Beach Causeway',
    draft: {
      name: 'Starfish Causeway',
      pattern: 'switchback',
      timePreset: 'dawn',
      snowfallPct: 20,
      snowDepthMultiplier: 1.25,
      drivewayCount: 4,
      targetClearPct: 100,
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
  const safeName = draft.name.trim() || 'Vice Custom Metropolis';
  const roadW = 8.8;
  const sideW = 7.4;
  let spawn = { x: 0, z: 78, heading: Math.PI * 0.5 };
  let roads: RoadSegment[] = [];
  let candidateStops: CityStop[] = [];

  if (draft.pattern === 'figureEight') {
    spawn = { x: 0, z: 78, heading: Math.PI * 0.5 };
    roads = [
      { x1: -80, z1: 78, x2: 80, z2: 78, width: roadW },
      { x1: 80, z1: 78, x2: 80, z2: 0, width: roadW },
      { x1: 80, z1: 0, x2: -80, z2: 0, width: roadW + 0.6 },
      { x1: -80, z1: 0, x2: -80, z2: -78, width: roadW },
      { x1: -80, z1: -78, x2: 80, z2: -78, width: roadW },
      { x1: 80, z1: -78, x2: 80, z2: 0, width: roadW },
      { x1: -80, z1: 0, x2: -80, z2: 78, width: roadW },
      { x1: 0, z1: -78, x2: 0, z2: 78, width: roadW },
      { x1: -40, z1: -78, x2: -40, z2: 78, width: sideW },
      { x1: 40, z1: -78, x2: 40, z2: 78, width: sideW },
    ];
    candidateStops = [
      { id: 'cs-1', name: 'Coral Hotel Hub', districtTag: 'West Loop', x: -40, z: 38, faceAngle: Math.PI * 0.5 },
      { id: 'cs-2', name: 'Sunset Pier Stop', districtTag: 'East Loop', x: 40, z: -38, faceAngle: -Math.PI * 0.5 },
      { id: 'cs-3', name: 'Flamingo Terminal', districtTag: 'North Side', x: -40, z: -38, faceAngle: Math.PI * 0.5 },
      { id: 'cs-4', name: 'Neon Club Plaza', districtTag: 'South Ave', x: 40, z: 38, faceAngle: -Math.PI * 0.5 },
      { id: 'cs-5', name: 'Bay Overlook', districtTag: 'North End', x: 0, z: -78, faceAngle: 0 },
      { id: 'cs-6', name: 'Central Busway', districtTag: 'Midtown', x: 0, z: 0, faceAngle: Math.PI },
    ];
  } else if (draft.pattern === 'plaza') {
    spawn = { x: -78, z: 72, heading: Math.PI * 0.5 };
    roads = [
      { x1: -22, z1: 0, x2: 22, z2: 0, width: 13.5 },
      { x1: -82, z1: 0, x2: 82, z2: 0, width: roadW + 0.8 },
      { x1: 0, z1: -82, x2: 0, z2: 82, width: roadW + 0.8 },
      { x1: -78, z1: 72, x2: 78, z2: 72, width: roadW },
      { x1: -78, z1: -72, x2: 78, z2: -72, width: roadW },
      { x1: -78, z1: -72, x2: -78, z2: 72, width: roadW },
      { x1: 78, z1: -72, x2: 78, z2: 72, width: roadW },
      { x1: -40, z1: -72, x2: -40, z2: 72, width: sideW },
      { x1: 40, z1: -72, x2: 40, z2: 72, width: sideW },
      { x1: -78, z1: -36, x2: 78, z2: -36, width: sideW },
      { x1: -78, z1: 36, x2: 78, z2: 36, width: sideW },
    ];
    candidateStops = [
      { id: 'cs-1', name: 'Wynwood Bakery', districtTag: 'Midtown', x: -40, z: -36, faceAngle: 0 },
      { id: 'cs-2', name: 'Espresso Lounge', districtTag: 'East Strip', x: 40, z: -36, faceAngle: 0 },
      { id: 'cs-3', name: 'City Hall', districtTag: 'Civic Center', x: -40, z: 36, faceAngle: Math.PI },
      { id: 'cs-4', name: 'Vice Records', districtTag: 'North Mall', x: 40, z: 36, faceAngle: Math.PI },
      { id: 'cs-5', name: 'Plaza Arcade', districtTag: 'South Gate', x: 0, z: 72, faceAngle: Math.PI },
      { id: 'cs-6', name: 'Downtown Square', districtTag: 'Core', x: 0, z: 0, faceAngle: 0 },
    ];
  } else if (draft.pattern === 'switchback') {
    spawn = { x: -80, z: 80, heading: Math.PI * 0.5 };
    roads = [
      { x1: -80, z1: 80, x2: 80, z2: 80, width: roadW },
      { x1: 80, z1: 80, x2: 80, z2: 26, width: roadW },
      { x1: 80, z1: 26, x2: -80, z2: 26, width: roadW },
      { x1: -80, z1: 26, x2: -80, z2: -26, width: roadW },
      { x1: -80, z1: -26, x2: 80, z2: -26, width: roadW },
      { x1: 80, z1: -26, x2: 80, z2: -80, width: roadW },
      { x1: 80, z1: -80, x2: -80, z2: -80, width: roadW },
      { x1: 0, z1: -80, x2: 0, z2: 80, width: sideW },
      { x1: -40, z1: -80, x2: -40, z2: 80, width: sideW },
      { x1: 40, z1: -80, x2: 40, z2: 80, width: sideW },
    ];
    candidateStops = [
      { id: 'cs-1', name: 'Palm Suites', districtTag: 'Terrace', x: 0, z: 26, faceAngle: Math.PI },
      { id: 'cs-2', name: 'Skyline Club', districtTag: 'Overlook', x: 0, z: -26, faceAngle: 0 },
      { id: 'cs-3', name: 'Marina Depot', districtTag: 'West Pier', x: -80, z: -26, faceAngle: Math.PI * 0.5 },
      { id: 'cs-4', name: 'Cabana Cafe', districtTag: 'East Bend', x: 80, z: 26, faceAngle: -Math.PI * 0.5 },
      { id: 'cs-5', name: 'Causeway Gate', districtTag: 'South Bay', x: -40, z: -80, faceAngle: 0 },
      { id: 'cs-6', name: 'Ocean Overpass', districtTag: 'North Strip', x: 40, z: 80, faceAngle: Math.PI },
    ];
  } else {
    spawn = { x: 0, z: 82, heading: Math.PI };
    roads = [
      { x1: -82, z1: 82, x2: 82, z2: 82, width: roadW + 0.6 },
      { x1: 82, z1: 82, x2: 82, z2: -82, width: roadW + 0.6 },
      { x1: 82, z1: -82, x2: -82, z2: -82, width: roadW + 0.6 },
      { x1: -82, z1: -82, x2: -82, z2: 82, width: roadW + 0.6 },
      { x1: -82, z1: 0, x2: 0, z2: -82, width: sideW + 0.4 },
      { x1: 0, z1: -82, x2: 82, z2: 0, width: sideW + 0.4 },
      { x1: 82, z1: 0, x2: 0, z2: 82, width: sideW + 0.4 },
      { x1: 0, z1: 82, x2: -82, z2: 0, width: sideW + 0.4 },
      { x1: -82, z1: 0, x2: 82, z2: 0, width: roadW },
      { x1: 0, z1: -82, x2: 0, z2: 82, width: roadW },
      { x1: -18, z1: 0, x2: 18, z2: 0, width: 13.0 },
    ];
    candidateStops = [
      { id: 'cs-1', name: 'Star Island Club', districtTag: 'Center', x: 0, z: 0, faceAngle: Math.PI },
      { id: 'cs-2', name: 'West Yachts', districtTag: 'Bayfront', x: -41, z: 41, faceAngle: Math.PI * 0.25 },
      { id: 'cs-3', name: 'East Spire', districtTag: 'Condos', x: 41, z: -41, faceAngle: -Math.PI * 0.75 },
      { id: 'cs-4', name: 'North Pier', districtTag: 'Marina', x: 0, z: -82, faceAngle: 0 },
      { id: 'cs-5', name: 'Beach Resort', districtTag: 'South Ave', x: 82, z: 82, faceAngle: -Math.PI * 0.75 },
      { id: 'cs-6', name: 'West Harbor', districtTag: 'Slipway', x: -82, z: 0, faceAngle: Math.PI * 0.5 },
    ];
  }

  const requiredFares = Math.max(2, Math.min(6, Math.round(draft.drivewayCount)));

  const drifts: DriftPile[] = [];
  if (draft.hasIcePatches) {
    for (let i = 0; i < Math.min(12, roads.length); i++) {
      const seg = roads[i];
      if (seg.isDriveway) continue;
      const t = 0.24 + ((i * 0.27) % 0.52);
      const dx = seg.x1 + (seg.x2 - seg.x1) * t;
      const dz = seg.z1 + (seg.z2 - seg.z1) * t;
      if (Math.hypot(dx - spawn.x, dz - spawn.z) < 10) continue;
      drifts.push({
        x: Number(dx.toFixed(2)),
        z: Number(dz.toFixed(2)),
        radius: 3.6,
        height: 0.16,
      });
    }
  }

  const blockAnchors: [number, number][] = [
    [-60, -60],
    [-20, -60],
    [20, -60],
    [60, -60],
    [-60, -20],
    [-20, -20],
    [20, -20],
    [60, -20],
    [-60, 20],
    [-20, 20],
    [20, 20],
    [60, 20],
    [-60, 60],
    [-20, 60],
    [20, 60],
    [60, 60],
  ];

  const cabins: CabinPlacement[] = blockAnchors
    .map(([bx, bz], i): CabinPlacement => ({
      x: bx,
      z: bz,
      rotationY: (i % 4) * (Math.PI * 0.5),
      variant: (i % 3) as 0 | 1 | 2,
      scale: 1.25 + (i % 4) * 0.15,
    }))
    .filter((c) =>
      roads.every(
        (r) => distToSegment(c.x, c.z, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 5.0,
      ),
    )
    .slice(0, 14);

  const candidateLamps: LampPlacement[] = [
    { x: -48, z: 48, rotationY: 0 },
    { x: 48, z: 48, rotationY: 0 },
    { x: -48, z: -48, rotationY: 0 },
    { x: 48, z: -48, rotationY: 0 },
    { x: -88, z: 0, rotationY: Math.PI * 0.5 },
    { x: 88, z: 0, rotationY: -Math.PI * 0.5 },
    { x: 0, z: 88, rotationY: Math.PI },
    { x: 0, z: -88, rotationY: 0 },
  ];

  const lamps = candidateLamps.filter((l) =>
    roads.every(
      (r) => distToSegment(l.x, l.z, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 1.8,
    ),
  );

  const timeMeta =
    CUSTOM_TIME_OPTIONS.find((t) => t.id === draft.timePreset) ?? CUSTOM_TIME_OPTIONS[2];
  const layoutMeta =
    CUSTOM_LAYOUT_OPTIONS.find((l) => l.id === draft.pattern) ?? CUSTOM_LAYOUT_OPTIONS[0];

  return {
    id: `custom-${Date.now()}`,
    index: 0,
    name: safeName,
    subtitle: `${layoutMeta.label} · ${timeMeta.label} · ${
      draft.hasIcePatches ? 'Wet Asphalt' : 'Dry Tarmac'
    }`,
    requiredFares,
    targetClearPct: 100,
    snowDepthMultiplier: Number(draft.snowDepthMultiplier.toFixed(2)),
    baseSnowfall: Number((draft.snowfallPct / 100).toFixed(2)),
    startTimeOfDay: timeMeta.startTimeOfDay,
    dayCycleSpeed: 0.0022,
    hasIcePatches: draft.hasIcePatches,
    spawn,
    roads,
    stops: candidateStops,
    drifts,
    cabins,
    lamps,
    parTimeSec: Math.round(90 + requiredFares * 20),
    timeLimitSec: 300,
    rewardBonus: Math.round(150 + requiredFares * 30 + (draft.hasIcePatches ? 45 : 0)),
  };
}
