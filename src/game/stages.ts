import {
  CabinPlacement,
  DriftPile,
  LampPlacement,
  RoadSegment,
  StageConfig,
} from './types';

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

function createLevelTemplate(
  levelIdx: number,
): {
  spawn: { x: number; z: number; heading: number };
  roads: RoadSegment[];
  drifts: DriftPile[];
  cabins: CabinPlacement[];
  lamps: LampPlacement[];
} {
  const archetype = levelIdx % 6;
  const levelNum = levelIdx + 1;
  const scale = 0.92 + (levelIdx / 24) * 0.2;
  const roadW = Math.max(4.1, 4.9 - (levelIdx / 24) * 0.55);

  let roads: RoadSegment[] = [];
  let spawn = { x: 0, z: 16, heading: Math.PI };

  if (archetype === 0) {
    // Classic Alpine Loop + Cross Avenue
    const r = Math.min(19.5, Math.round(15.5 * scale));
    spawn = { x: 0, z: r, heading: Math.PI };
    roads = [
      { x1: -r, z1: r, x2: r, z2: r, width: roadW },
      { x1: r, z1: r, x2: r, z2: -r, width: roadW },
      { x1: r, z1: -r, x2: -r, z2: -r, width: roadW },
      { x1: -r, z1: -r, x2: -r, z2: r, width: roadW },
      { x1: -r, z1: 0, x2: r, z2: 0, width: roadW - 0.3 },
      { x1: -r, z1: -7, x2: -8, z2: -7, width: 3.4, isDriveway: true, label: 'Baker Cabin' },
      { x1: r, z1: 8, x2: 8, z2: 8, width: 3.4, isDriveway: true, label: 'Woodsman Lodge' },
      { x1: 0, z1: -r, x2: 0, z2: -8.5, width: 3.5, isDriveway: true, label: 'Post Office' },
    ];
    if (levelNum >= 12) {
      roads.push({ x1: 0, z1: r, x2: 0, z2: 8.5, width: 3.4, isDriveway: true, label: 'Lantern Inn' });
    }
  } else if (archetype === 1) {
    // Pinecrest Plaza & Feeder Wings
    spawn = { x: -18, z: 16, heading: Math.PI * 0.5 };
    roads = [
      { x1: -7, z1: 0, x2: 7, z2: 0, width: 9.2 },
      { x1: -20, z1: 0, x2: 20, z2: 0, width: roadW },
      { x1: 0, z1: -20, x2: 0, z2: 20, width: roadW },
      { x1: -18, z1: 16, x2: 18, z2: 16, width: roadW - 0.2 },
      { x1: -18, z1: 0, x2: -18, z2: 16, width: roadW - 0.2 },
      { x1: 18, z1: 0, x2: 18, z2: 16, width: roadW - 0.2 },
      { x1: -12, z1: 0, x2: -12, z2: -13, width: 3.7, isDriveway: true, label: 'Alpine Bakery' },
      { x1: 12, z1: 0, x2: 12, z2: -13, width: 3.7, isDriveway: true, label: 'Clockmaker' },
      { x1: 0, z1: -20, x2: -10, z2: -20, width: 3.6, isDriveway: true, label: 'Bell Tower' },
    ];
    if (levelNum >= 10) {
      roads.push({ x1: 0, z1: -20, x2: 10, z2: -20, width: 3.5, isDriveway: true, label: 'East Forge' });
    }
  } else if (archetype === 2) {
    // Chalet S-Curve Switchbacks
    spawn = { x: -20, z: 19, heading: Math.PI * 0.5 };
    roads = [
      { x1: -20, z1: 19, x2: 18, z2: 19, width: roadW },
      { x1: 18, z1: 19, x2: 18, z2: 6, width: roadW },
      { x1: 18, z1: 6, x2: -18, z2: 6, width: roadW },
      { x1: -18, z1: 6, x2: -18, z2: -7, width: roadW },
      { x1: -18, z1: -7, x2: 18, z2: -7, width: roadW },
      { x1: 18, z1: -7, x2: 18, z2: -19, width: roadW },
      { x1: 18, z1: -19, x2: -17, z2: -19, width: roadW },
      { x1: 0, z1: 19, x2: 0, z2: 12.5, width: 3.6, isDriveway: true, label: 'East Chalet' },
      { x1: 0, z1: -7, x2: 0, z2: -13.5, width: 3.6, isDriveway: true, label: 'Ridge Overlook' },
      { x1: -18, z1: -7, x2: -18, z2: -16, width: 3.7, isDriveway: true, label: 'Ski Depot' },
    ];
  } else if (archetype === 3) {
    // Double Diamond Ring & Summit Plaza
    spawn = { x: 0, z: 20, heading: Math.PI };
    roads = [
      { x1: -19, z1: 19, x2: 19, z2: 19, width: roadW },
      { x1: 19, z1: 19, x2: 19, z2: -19, width: roadW },
      { x1: 19, z1: -19, x2: -19, z2: -19, width: roadW },
      { x1: -19, z1: -19, x2: -19, z2: 19, width: roadW },
      { x1: -19, z1: 0, x2: 0, z2: -19, width: roadW - 0.3 },
      { x1: 0, z1: -19, x2: 19, z2: 0, width: roadW - 0.3 },
      { x1: 19, z1: 0, x2: 0, z2: 19, width: roadW - 0.3 },
      { x1: 0, z1: 19, x2: -19, z2: 0, width: roadW - 0.3 },
      { x1: -5, z1: 0, x2: 5, z2: 0, width: 8.4 },
      { x1: -19, z1: 10, x2: -12, z2: 10, width: 3.6, isDriveway: true, label: 'Summit Lodge' },
      { x1: 19, z1: -10, x2: 12, z2: -10, width: 3.6, isDriveway: true, label: 'Observatory' },
      { x1: 0, z1: -19, x2: 0, z2: -11, width: 3.6, isDriveway: true, label: 'North Chapel' },
    ];
  } else if (archetype === 4) {
    // Twin Boulevard & Cul-de-Sac Spurs
    spawn = { x: -18, z: 0, heading: -Math.PI * 0.5 };
    roads = [
      { x1: -19, z1: 0, x2: 19, z2: 0, width: roadW + 0.3 },
      { x1: -10, z1: -18, x2: -10, z2: 18, width: roadW - 0.2 },
      { x1: 10, z1: -18, x2: 10, z2: 18, width: roadW - 0.2 },
      { x1: -18, z1: -17, x2: 18, z2: -17, width: roadW - 0.2 },
      { x1: -18, z1: 17, x2: 18, z2: 17, width: roadW - 0.2 },
      { x1: 0, z1: 0, x2: 0, z2: -10, width: 3.6, isDriveway: true, label: 'Ranger Cabin' },
      { x1: 0, z1: 0, x2: 0, z2: 10, width: 3.6, isDriveway: true, label: 'Tea House' },
      { x1: -10, z1: 9, x2: -18, z2: 9, width: 3.5, isDriveway: true, label: 'Mill Barn' },
      { x1: 10, z1: -9, x2: 18, z2: -9, width: 3.5, isDriveway: true, label: 'Snow Clinic' },
    ];
  } else {
    // Aurora Citadel Star Grid (also powers Level 25 Finale!)
    spawn = { x: 0, z: 19.5, heading: Math.PI };
    roads = [
      { x1: -19, z1: 19, x2: 19, z2: 19, width: roadW },
      { x1: 19, z1: 19, x2: 19, z2: -19, width: roadW },
      { x1: 19, z1: -19, x2: -19, z2: -19, width: roadW },
      { x1: -19, z1: -19, x2: -19, z2: 19, width: roadW },
      { x1: -19, z1: 0, x2: 19, z2: 0, width: roadW - 0.2 },
      { x1: 0, z1: -19, x2: 0, z2: 19, width: roadW - 0.2 },
      { x1: -15, z1: -15, x2: 15, z2: 15, width: roadW - 0.4 },
      { x1: -15, z1: 15, x2: 15, z2: -15, width: roadW - 0.4 },
      { x1: -19, z1: 9, x2: -12, z2: 9, width: 3.5, isDriveway: true, label: 'Aurora Gate' },
      { x1: 19, z1: -9, x2: 12, z2: -9, width: 3.5, isDriveway: true, label: 'Beacon Hall' },
      { x1: 9, z1: 19, x2: 9, z2: 12, width: 3.5, isDriveway: true, label: 'Hearth Depot' },
      { x1: -9, z1: -19, x2: -9, z2: -12, width: 3.5, isDriveway: true, label: 'Frost Tower' },
    ];
  }

  // Generate escalating deep snowdrifts placed right along main roads (away from spawn)
  const mainRoads = roads.filter((r) => !r.isDriveway);
  const driftCount = Math.min(11, 3 + Math.floor(levelIdx / 2.6));
  const drifts: DriftPile[] = [];
  for (let d = 0; d < driftCount; d++) {
    const seg = mainRoads[(d * 3 + levelIdx) % mainRoads.length];
    const t = 0.24 + ((d * 0.29 + levelIdx * 0.13) % 0.56);
    const dx = seg.x1 + (seg.x2 - seg.x1) * t;
    const dz = seg.z1 + (seg.z2 - seg.z1) * t;
    if (Math.hypot(dx - spawn.x, dz - spawn.z) < 5.5) continue;
    drifts.push({
      x: Number(dx.toFixed(2)),
      z: Number(dz.toFixed(2)),
      radius: Number((2.4 + (levelIdx / 24) * 1.45 + (d % 2) * 0.25).toFixed(2)),
      height: Number((0.78 + (levelIdx / 24) * 0.72).toFixed(2)),
    });
  }

  // Place colorful alpine cabins safely outside road corridors
  const candidateCabins: CabinPlacement[] = [
    { x: -24.5, z: 12.0, rotationY: Math.PI * 0.5, variant: (levelIdx % 3) as 0 | 1 | 2, scale: 1.08 },
    { x: 24.5, z: -12.0, rotationY: -Math.PI * 0.5, variant: ((levelIdx + 1) % 3) as 0 | 1 | 2, scale: 1.1 },
    { x: -24.5, z: -12.0, rotationY: Math.PI * 0.5, variant: ((levelIdx + 2) % 3) as 0 | 1 | 2, scale: 1.05 },
    { x: 24.5, z: 12.0, rotationY: -Math.PI * 0.5, variant: (levelIdx % 3) as 0 | 1 | 2, scale: 1.04 },
    { x: -7.5, z: -24.5, rotationY: 0, variant: ((levelIdx + 1) % 3) as 0 | 1 | 2, scale: 1.06 },
    { x: 7.5, z: -24.5, rotationY: 0, variant: ((levelIdx + 2) % 3) as 0 | 1 | 2, scale: 1.06 },
    { x: -6.5, z: 11.0, rotationY: Math.PI, variant: 0, scale: 0.98 },
    { x: 6.5, z: -11.0, rotationY: 0, variant: 1, scale: 1.0 },
    { x: -13.5, z: 24.5, rotationY: Math.PI, variant: 2, scale: 1.04 },
    { x: 13.5, z: 24.5, rotationY: Math.PI, variant: 0, scale: 1.02 },
  ];

  const cabins = candidateCabins
    .filter((c) =>
      roads.every(
        (r) => distToSegment(c.x, c.z, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 3.2,
      ),
    )
    .slice(0, 7);

  // Place warm streetlamps safely along perimeter corners without blocking roads
  const candidateLamps: LampPlacement[] = [
    { x: -22.2, z: 19.0, rotationY: Math.PI * 0.5 },
    { x: 22.2, z: 19.0, rotationY: -Math.PI * 0.5 },
    { x: 22.2, z: -19.0, rotationY: -Math.PI * 0.5 },
    { x: -22.2, z: -19.0, rotationY: Math.PI * 0.5 },
    { x: -4.8, z: -4.8, rotationY: Math.PI * 0.25 },
    { x: 4.8, z: 4.8, rotationY: -Math.PI * 0.75 },
    { x: -22.0, z: 0, rotationY: Math.PI * 0.5 },
    { x: 22.0, z: 0, rotationY: -Math.PI * 0.5 },
  ];

  const lamps = candidateLamps
    .filter((l) =>
      roads.every(
        (r) => distToSegment(l.x, l.z, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 1.15,
      ),
    )
    .slice(0, 7);

  return { spawn, roads, drifts, cabins, lamps };
}

const LEVEL_CATALOG: { name: string; subtitle: string; startTimeOfDay: number }[] = [
  { name: 'Timberlane Loop', subtitle: 'Morning Frost & Cozy Cabins', startTimeOfDay: 0.34 },
  { name: 'Maple Hearth Way', subtitle: 'Fresh Powder & Corner Berms', startTimeOfDay: 0.42 },
  { name: 'Pinecrest Commons', subtitle: 'Town Plaza & Baker Spurs', startTimeOfDay: 0.52 },
  { name: 'Cedar Creek Bend', subtitle: 'Crisp Afternoon Drifts', startTimeOfDay: 0.58 },
  { name: 'Glacier Brook Pass', subtitle: 'First Black-Ice Warnings', startTimeOfDay: 0.64 },
  { name: 'Lantern Square', subtitle: 'Golden Dusk Streetlamp Run', startTimeOfDay: 0.72 },
  { name: 'Whispering Pines', subtitle: 'Thick Canopy Snow Squall', startTimeOfDay: 0.28 },
  { name: 'Silver Bell Plaza', subtitle: 'Multi-Driveway Rush Shift', startTimeOfDay: 0.48 },
  { name: 'Chalet Ridge', subtitle: 'Twilight Switchbacks & Ice', startTimeOfDay: 0.74 },
  { name: 'Frostbite Crossing', subtitle: 'Slick Curves & Heavy Berms', startTimeOfDay: 0.82 },
  { name: 'Starlight Hollow', subtitle: 'Aurora Ribbons Over Town', startTimeOfDay: 0.90 },
  { name: 'Snowdrop Overlook', subtitle: 'High-Altitude Whiteout Flurry', startTimeOfDay: 0.24 },
  { name: 'Emberstone Mile', subtitle: 'Deep Freeze & Rapid Snowfall', startTimeOfDay: 0.77 },
  { name: 'Northwind Terrace', subtitle: 'Gale Crosswinds & Ice Patches', startTimeOfDay: 0.86 },
  { name: 'Crystal Basin', subtitle: 'Midnight Diamond Network', startTimeOfDay: 0.94 },
  { name: 'Timberwolf Trail', subtitle: 'Relentless Blizzard Front', startTimeOfDay: 0.16 },
  { name: 'Icicle Promenade', subtitle: 'Slick Glass-Frost Boulevards', startTimeOfDay: 0.69 },
  { name: 'Aurora Valley', subtitle: 'Emerald Sky & Deep Drifts', startTimeOfDay: 0.91 },
  { name: 'Frostpeak Summit', subtitle: 'Alpine Peak & Grand Plaza', startTimeOfDay: 0.93 },
  { name: 'Obsidian Gorge', subtitle: 'Zero-Visibility Ice Squall', startTimeOfDay: 0.08 },
  { name: 'Cobalt Ridge', subtitle: 'Four-Way Blizzard Junctions', startTimeOfDay: 0.79 },
  { name: 'Saffron Spire', subtitle: 'Heavy Berm Mountain Grid', startTimeOfDay: 0.88 },
  { name: 'Polaris Watch', subtitle: 'Extreme Snow Depth Marathon', startTimeOfDay: 0.96 },
  { name: 'Valkyrie Switchback', subtitle: 'Subzero Storm Endurance', startTimeOfDay: 0.04 },
  { name: 'Aurora Citadel', subtitle: 'Level 25 Finale · Grand Blizzard', startTimeOfDay: 0.92 },
];

export const STAGES: StageConfig[] = LEVEL_CATALOG.map((meta, idx) => {
  const levelNum = idx + 1;
  const progress = idx / 24;
  const layout = createLevelTemplate(idx);

  return {
    id: `level-${String(levelNum).padStart(2, '0')}`,
    index: idx,
    name: meta.name,
    subtitle: `Level ${String(levelNum).padStart(2, '0')}/25 · ${meta.subtitle}`,
    targetClearPct: Math.round(78 + progress * 14), // 78% -> 92%
    snowDepthMultiplier: Number((0.8 + progress * 1.08).toFixed(2)), // 0.80x -> 1.88x
    baseSnowfall: Number((0.35 + progress * 0.63).toFixed(2)), // 0.35 -> 0.98
    startTimeOfDay: meta.startTimeOfDay,
    dayCycleSpeed: 1 / Math.max(70, 118 - idx * 2),
    hasIcePatches: levelNum >= 5,
    spawn: layout.spawn,
    roads: layout.roads,
    drifts: layout.drifts,
    cabins: layout.cabins,
    lamps: layout.lamps,
    parTimeSec: Math.round(72 + progress * 75),
    timeLimitSec: 150 + idx * 5,
    rewardBonus: Math.round(110 + idx * 22 + (levelNum === 25 ? 250 : 0)),
  };
});
