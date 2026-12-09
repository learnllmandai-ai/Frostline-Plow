import {
  CabinPlacement,
  CityStop,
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

const STOP_NAMES_BY_ARCHETYPE: { name: string; tag: string }[][] = [
  [
    { name: 'Ocean View Terminal', tag: 'Beachfront' },
    { name: 'Coral Avenue Hub', tag: 'Midtown' },
    { name: 'Sunset Marina Pier', tag: 'Harbor' },
    { name: 'Flamingo Plaza', tag: 'Art Deco' },
    { name: 'Bayfront Promenade', tag: 'Boardwalk' },
    { name: 'Neon Pier Station', tag: 'South Pier' },
    { name: 'Palms Grand Hotel', tag: 'North Strip' },
    { name: 'Vice Transit Central', tag: 'Downtown' },
  ],
  [
    { name: 'Starfish Megamall', tag: 'Downtown' },
    { name: 'Palm Espresso Corner', tag: 'Westside' },
    { name: 'Vice Records Plaza', tag: 'Music Row' },
    { name: 'Mirage Casino Strip', tag: 'North Strip' },
    { name: 'Harbor Customs Gate', tag: 'Docks' },
    { name: 'Bellagio Bay Bistro', tag: 'East Ave' },
    { name: 'Leonida Tech Park', tag: 'Midtown' },
    { name: 'Pelican Yacht Slip', tag: 'Marina' },
  ],
  [
    { name: 'Skyline Overlook', tag: 'Hillcrest' },
    { name: 'Mango Club Depot', tag: 'Switchback' },
    { name: 'Key West Causeway', tag: 'Bridge' },
    { name: 'Cabana Suites', tag: 'Terrace' },
    { name: 'Pelican Bay Terminal', tag: 'Bay Curve' },
    { name: 'Biscayne Metro Hub', tag: 'Transit' },
    { name: 'Coral Gables Station', tag: 'West End' },
    { name: 'Sunset Boardwalk', tag: 'Oceanfront' },
  ],
  [
    { name: 'Diamond Grand Casino', tag: 'Center Strip' },
    { name: 'Velvet Skyscraper', tag: 'Highrise' },
    { name: 'Observatory Pier', tag: 'East Bay' },
    { name: 'Tropicana Convention', tag: 'North Ave' },
    { name: 'Emerald Lagoon Gate', tag: 'West Cove' },
    { name: 'Solstice Resort', tag: 'Boulevard' },
    { name: 'Star Island Bridge', tag: 'Causeway' },
    { name: 'Neon Club Row', tag: 'South Strip' },
  ],
  [
    { name: 'Wynwood Arts Hub', tag: 'Arts District' },
    { name: 'Vice Civic Plaza', tag: 'Government' },
    { name: 'Little Cuba Bakery', tag: 'Calle Ocho' },
    { name: 'Bayshore Stadium', tag: 'Promenade' },
    { name: 'Sunset IMAX Center', tag: 'Midtown' },
    { name: 'Marina Superpier', tag: 'Slipway' },
    { name: 'Cross-Town Busway', tag: 'Expressway' },
    { name: 'Flamingo Gardens', tag: 'Eastside' },
  ],
  [
    { name: 'Citadel Financial Tower', tag: 'Financial' },
    { name: 'Aurora Yacht Terminal', tag: 'Superpier' },
    { name: 'Vice Metro Arena', tag: 'Stadium' },
    { name: 'Neon Galleria Mall', tag: 'West Gate' },
    { name: 'Royal Flamingo Suites', tag: 'Strip South' },
    { name: 'Grand Ocean Highway', tag: 'Oceanfront' },
    { name: 'Port Vice Exchange', tag: 'Harbor' },
    { name: 'Leonida Central Station', tag: 'Core Hub' },
  ],
];

// Mega GTA-scale coastal metropolis grid spanning roughly -92..+92 across multi-lane boulevards
function createLevelTemplate(
  levelIdx: number,
): {
  spawn: { x: number; z: number; heading: number };
  roads: RoadSegment[];
  stops: CityStop[];
  drifts: DriftPile[];
  cabins: CabinPlacement[];
  lamps: LampPlacement[];
} {
  const archetype = levelIdx % 6;
  const roadW = Math.max(8.2, 9.8 - (levelIdx / 24) * 1.2);
  const sideW = 7.4;

  let roads: RoadSegment[] = [];
  let spawn = { x: 0, z: 82, heading: Math.PI * 0.5 };
  let stopCoords: { x: number; z: number; faceAngle: number }[] = [];

  if (archetype === 0) {
    // Coastal Super-Grid Metropolis: outer 4-lane highway ring + mid avenues + cross boulevards
    const outer = 84;
    const mid = 42;
    spawn = { x: -16, z: outer, heading: Math.PI * 0.5 };
    roads = [
      // Outer Ring Highway
      { x1: -outer, z1: outer, x2: outer, z2: outer, width: roadW + 1.2 },
      { x1: outer, z1: outer, x2: outer, z2: -outer, width: roadW + 1.2 },
      { x1: outer, z1: -outer, x2: -outer, z2: -outer, width: roadW + 1.2 },
      { x1: -outer, z1: -outer, x2: -outer, z2: outer, width: roadW + 1.2 },
      // Inner Avenue Grid
      { x1: -outer, z1: 0, x2: outer, z2: 0, width: roadW + 0.6 },
      { x1: 0, z1: -outer, x2: 0, z2: outer, width: roadW + 0.6 },
      { x1: -mid, z1: -outer, x2: -mid, z2: outer, width: sideW },
      { x1: mid, z1: -outer, x2: mid, z2: outer, width: sideW },
      { x1: -outer, z1: -mid, x2: outer, z2: -mid, width: sideW },
      { x1: -outer, z1: mid, x2: outer, z2: mid, width: sideW },
      // Express Central Terminal Loop
      { x1: -16, z1: 0, x2: 16, z2: 0, width: 12.0 },
    ];
    stopCoords = [
      { x: -42, z: 42, faceAngle: Math.PI * 0.25 },
      { x: 42, z: -42, faceAngle: -Math.PI * 0.75 },
      { x: 0, z: -42, faceAngle: 0 },
      { x: 0, z: 42, faceAngle: Math.PI },
      { x: -84, z: 0, faceAngle: Math.PI * 0.5 },
      { x: 84, z: 0, faceAngle: -Math.PI * 0.5 },
      { x: 84, z: -84, faceAngle: -Math.PI * 0.75 },
      { x: -84, z: 84, faceAngle: Math.PI * 0.25 },
    ];
  } else if (archetype === 1) {
    // Vice Downtown Core & Twin Harbor Causeways
    spawn = { x: -78, z: 74, heading: Math.PI * 0.5 };
    roads = [
      { x1: -22, z1: 0, x2: 22, z2: 0, width: 13.5 }, // Grand Terminal Plaza
      { x1: -86, z1: 0, x2: 86, z2: 0, width: roadW + 1.0 },
      { x1: 0, z1: -86, x2: 0, z2: 86, width: roadW + 1.0 },
      { x1: -78, z1: 74, x2: 78, z2: 74, width: roadW },
      { x1: -78, z1: -74, x2: 78, z2: -74, width: roadW },
      { x1: -78, z1: -74, x2: -78, z2: 74, width: roadW },
      { x1: 78, z1: -74, x2: 78, z2: 74, width: roadW },
      { x1: -40, z1: -74, x2: -40, z2: 74, width: sideW },
      { x1: 40, z1: -74, x2: 40, z2: 74, width: sideW },
      { x1: -78, z1: -37, x2: 78, z2: -37, width: sideW },
      { x1: -78, z1: 37, x2: 78, z2: 37, width: sideW },
    ];
    stopCoords = [
      { x: -40, z: -37, faceAngle: 0 },
      { x: 40, z: -37, faceAngle: 0 },
      { x: -40, z: 37, faceAngle: Math.PI },
      { x: 40, z: 37, faceAngle: Math.PI },
      { x: 0, z: -74, faceAngle: 0 },
      { x: 78, z: 74, faceAngle: -Math.PI * 0.75 },
      { x: -78, z: -74, faceAngle: Math.PI * 0.25 },
      { x: 0, z: 0, faceAngle: Math.PI },
    ];
  } else if (archetype === 2) {
    // Sweeping Causeway Switchbacks & North-South Spine
    spawn = { x: -82, z: 82, heading: Math.PI * 0.5 };
    roads = [
      { x1: -82, z1: 82, x2: 82, z2: 82, width: roadW + 0.8 },
      { x1: 82, z1: 82, x2: 82, z2: 28, width: roadW },
      { x1: 82, z1: 28, x2: -82, z2: 28, width: roadW },
      { x1: -82, z1: 28, x2: -82, z2: -28, width: roadW },
      { x1: -82, z1: -28, x2: 82, z2: -28, width: roadW },
      { x1: 82, z1: -28, x2: 82, z2: -82, width: roadW },
      { x1: 82, z1: -82, x2: -82, z2: -82, width: roadW + 0.8 },
      // Cross connectors so buses can shortcut or loop cleanly
      { x1: 0, z1: -82, x2: 0, z2: 82, width: sideW + 0.6 },
      { x1: -42, z1: -82, x2: -42, z2: 82, width: sideW },
      { x1: 42, z1: -82, x2: 42, z2: 82, width: sideW },
    ];
    stopCoords = [
      { x: 0, z: 28, faceAngle: Math.PI },
      { x: 82, z: 28, faceAngle: -Math.PI * 0.5 },
      { x: -82, z: -28, faceAngle: Math.PI * 0.5 },
      { x: 0, z: -28, faceAngle: 0 },
      { x: -42, z: -82, faceAngle: 0 },
      { x: 42, z: 82, faceAngle: Math.PI },
      { x: 82, z: -82, faceAngle: -Math.PI * 0.75 },
      { x: -82, z: 28, faceAngle: Math.PI * 0.5 },
    ];
  } else if (archetype === 3) {
    // Diamond Boulevard Ring + Grand Diagonal Expressways
    spawn = { x: 0, z: 84, heading: Math.PI * 0.5 };
    roads = [
      { x1: -84, z1: 84, x2: 84, z2: 84, width: roadW + 1.0 },
      { x1: 84, z1: 84, x2: 84, z2: -84, width: roadW + 1.0 },
      { x1: 84, z1: -84, x2: -84, z2: -84, width: roadW + 1.0 },
      { x1: -84, z1: -84, x2: -84, z2: 84, width: roadW + 1.0 },
      // Diamond Express Loop
      { x1: -84, z1: 0, x2: 0, z2: -84, width: sideW + 0.8 },
      { x1: 0, z1: -84, x2: 84, z2: 0, width: sideW + 0.8 },
      { x1: 84, z1: 0, x2: 0, z2: 84, width: sideW + 0.8 },
      { x1: 0, z1: 84, x2: -84, z2: 0, width: sideW + 0.8 },
      // Central Axis
      { x1: -84, z1: 0, x2: 84, z2: 0, width: roadW },
      { x1: 0, z1: -84, x2: 0, z2: 84, width: roadW },
      { x1: -18, z1: 0, x2: 18, z2: 0, width: 13.0 },
    ];
    stopCoords = [
      { x: 0, z: 0, faceAngle: Math.PI },
      { x: -42, z: 42, faceAngle: Math.PI * 0.25 },
      { x: 42, z: -42, faceAngle: -Math.PI * 0.75 },
      { x: 0, z: -84, faceAngle: 0 },
      { x: -84, z: -84, faceAngle: Math.PI * 0.25 },
      { x: 84, z: 84, faceAngle: -Math.PI * 0.75 },
      { x: -84, z: 0, faceAngle: Math.PI * 0.5 },
      { x: 84, z: 0, faceAngle: -Math.PI * 0.5 },
    ];
  } else if (archetype === 4) {
    // Dense 5x5 Downtown Metropolis Avenue Matrix
    spawn = { x: -80, z: 0, heading: -Math.PI * 0.5 };
    roads = [
      { x1: -82, z1: 0, x2: 82, z2: 0, width: roadW + 1.2 },
      { x1: -82, z1: 42, x2: 82, z2: 42, width: sideW + 0.5 },
      { x1: -82, z1: -42, x2: 82, z2: -42, width: sideW + 0.5 },
      { x1: -82, z1: 82, x2: 82, z2: 82, width: roadW + 0.8 },
      { x1: -82, z1: -82, x2: 82, z2: -82, width: roadW + 0.8 },
      { x1: 0, z1: -82, x2: 0, z2: 82, width: roadW + 1.2 },
      { x1: -42, z1: -82, x2: -42, z2: 82, width: sideW + 0.5 },
      { x1: 42, z1: -82, x2: 42, z2: 82, width: sideW + 0.5 },
      { x1: -82, z1: -82, x2: -82, z2: 82, width: roadW + 0.8 },
      { x1: 82, z1: -82, x2: 82, z2: 82, width: roadW + 0.8 },
    ];
    stopCoords = [
      { x: 0, z: -42, faceAngle: 0 },
      { x: 0, z: 42, faceAngle: Math.PI },
      { x: -42, z: 0, faceAngle: Math.PI * 0.5 },
      { x: 42, z: 0, faceAngle: -Math.PI * 0.5 },
      { x: 82, z: 82, faceAngle: -Math.PI * 0.75 },
      { x: -82, z: -82, faceAngle: Math.PI * 0.25 },
      { x: 42, z: -82, faceAngle: 0 },
      { x: -42, z: 82, faceAngle: Math.PI },
    ];
  } else {
    // Grand Star Island Radial Citadel & Ring Highway
    spawn = { x: 0, z: 85, heading: Math.PI };
    roads = [
      { x1: -85, z1: 85, x2: 85, z2: 85, width: roadW + 1.2 },
      { x1: 85, z1: 85, x2: 85, z2: -85, width: roadW + 1.2 },
      { x1: 85, z1: -85, x2: -85, z2: -85, width: roadW + 1.2 },
      { x1: -85, z1: -85, x2: -85, z2: 85, width: roadW + 1.2 },
      { x1: -85, z1: 0, x2: 85, z2: 0, width: roadW + 0.8 },
      { x1: 0, z1: -85, x2: 0, z2: 85, width: roadW + 0.8 },
      { x1: -44, z1: 44, x2: 44, z2: 44, width: sideW },
      { x1: 44, z1: 44, x2: 44, z2: -44, width: sideW },
      { x1: 44, z1: -44, x2: -44, z2: -44, width: sideW },
      { x1: -44, z1: -44, x2: -44, z2: 44, width: sideW },
      { x1: -66, z1: -66, x2: 66, z2: 66, width: sideW },
      { x1: -66, z1: 66, x2: 66, z2: -66, width: sideW },
    ];
    stopCoords = [
      { x: -44, z: 44, faceAngle: Math.PI * 0.25 },
      { x: 44, z: -44, faceAngle: -Math.PI * 0.75 },
      { x: 44, z: 44, faceAngle: -Math.PI * 0.75 },
      { x: -44, z: -44, faceAngle: Math.PI * 0.25 },
      { x: 85, z: 85, faceAngle: -Math.PI * 0.75 },
      { x: -85, z: -85, faceAngle: Math.PI * 0.25 },
      { x: 0, z: 44, faceAngle: Math.PI },
      { x: 0, z: -44, faceAngle: 0 },
    ];
  }

  const labels = STOP_NAMES_BY_ARCHETYPE[archetype];
  const stops: CityStop[] = stopCoords.map((pt, i) => ({
    id: `stop-${levelIdx}-${i}`,
    name: labels[i % labels.length].name,
    districtTag: labels[i % labels.length].tag,
    x: Number(pt.x.toFixed(2)),
    z: Number(pt.z.toFixed(2)),
    faceAngle: pt.faceAngle,
  }));

  // Coastal rain-slick puddles spread along wide boulevards
  const slickCount = levelIdx >= 4 ? Math.min(18, 6 + Math.floor((levelIdx - 3) * 0.6)) : 0;
  const drifts: DriftPile[] = [];
  for (let d = 0; d < slickCount; d++) {
    const seg = roads[(d * 3 + levelIdx) % roads.length];
    const t = 0.22 + ((d * 0.29 + levelIdx * 0.13) % 0.56);
    const dx = seg.x1 + (seg.x2 - seg.x1) * t;
    const dz = seg.z1 + (seg.z2 - seg.z1) * t;
    if (Math.hypot(dx - spawn.x, dz - spawn.z) < 10) continue;
    drifts.push({
      x: Number(dx.toFixed(2)),
      z: Number(dz.toFixed(2)),
      radius: Number((3.4 + (levelIdx / 24) * 1.6).toFixed(2)),
      height: 0.16,
    });
  }

  // Hero Art Deco Hotels & Neon Towers across city blocks (additional 60+ skyline towers are generated in models.ts)
  const blockAnchors: [number, number][] = [
    [-62, -62],
    [-21, -62],
    [21, -62],
    [62, -62],
    [-62, -21],
    [-21, -21],
    [21, -21],
    [62, -21],
    [-62, 21],
    [-21, 21],
    [21, 21],
    [62, 21],
    [-62, 62],
    [-21, 62],
    [21, 62],
    [62, 62],
    [-97, -45],
    [-97, 45],
    [97, -45],
    [97, 45],
    [-45, -97],
    [45, -97],
    [-45, 97],
    [45, 97],
  ];

  const cabins: CabinPlacement[] = blockAnchors
    .map(([bx, bz], i): CabinPlacement => ({
      x: bx,
      z: bz,
      rotationY: ((i + levelIdx) % 4) * (Math.PI * 0.5),
      variant: ((i + levelIdx) % 3) as 0 | 1 | 2,
      scale: 1.25 + ((i * 7 + levelIdx) % 5) * 0.14,
    }))
    .filter((c) =>
      roads.every(
        (r) => distToSegment(c.x, c.z, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 5.2,
      ),
    )
    .slice(0, 18);

  // Boulevard Cobra Streetlamps along main corners
  const lampGrid: LampPlacement[] = [];
  const coords = [-88, -46, 0, 46, 88];
  for (let gx = 0; gx < coords.length; gx++) {
    for (let gz = 0; gz < coords.length; gz++) {
      const lx = coords[gx] + 6.8;
      const lz = coords[gz] + 6.8;
      if (
        roads.every(
          (r) => distToSegment(lx, lz, r.x1, r.z1, r.x2, r.z2) > r.width * 0.5 + 1.8,
        )
      ) {
        lampGrid.push({ x: lx, z: lz, rotationY: ((gx + gz) % 4) * (Math.PI * 0.5) });
      }
    }
  }
  const lamps = lampGrid.slice(0, 16);

  return { spawn, roads, stops, drifts, cabins, lamps };
}

const LEVEL_CATALOG: { name: string; subtitle: string; startTimeOfDay: number }[] = [
  { name: 'Ocean Drive', subtitle: 'Palm Beachfront & First Bus Fares', startTimeOfDay: 0.44 },
  { name: 'Starfish Pier', subtitle: 'Boardwalk Express & Tourists', startTimeOfDay: 0.52 },
  { name: 'Little Cuba', subtitle: 'Morning Commuter Boulevards', startTimeOfDay: 0.34 },
  { name: 'Flamingo Strip', subtitle: 'Art Deco Hotels & Mega Stops', startTimeOfDay: 0.62 },
  { name: 'Biscayne Squall', subtitle: 'First Coastal Rain Slicks', startTimeOfDay: 0.68 },
  { name: 'Neon Club Row', subtitle: 'Sunset Strip Nightlife Rush', startTimeOfDay: 0.74 },
  { name: 'Wynwood Murals', subtitle: 'Gallery Hoppers & Crosswalks', startTimeOfDay: 0.48 },
  { name: 'Vice Harbor', subtitle: 'Multi-Pier Metropolis Shift', startTimeOfDay: 0.56 },
  { name: 'Key West Causeway', subtitle: 'Switchback Bridges & Rain', startTimeOfDay: 0.73 },
  { name: 'Mirage Mile', subtitle: 'Slick Curves & Express Fares', startTimeOfDay: 0.82 },
  { name: 'Leonida Nights', subtitle: 'Neon Skyline Boulevard', startTimeOfDay: 0.9 },
  { name: 'Sunrise Marina', subtitle: 'Early Yacht Club Departures', startTimeOfDay: 0.27 },
  { name: 'Coral Gables', subtitle: 'Evening Showtime Dispatch', startTimeOfDay: 0.76 },
  { name: 'Stormfront Quay', subtitle: 'Tropical Squall & Slick Turns', startTimeOfDay: 0.85 },
  { name: 'Diamond Strip', subtitle: 'Midnight Casino Superloop', startTimeOfDay: 0.93 },
  { name: 'Port Vice', subtitle: 'Heavy Downpour Dock Runs', startTimeOfDay: 0.18 },
  { name: 'Sunset Promenade', subtitle: 'Wet Tarmac Waterfront', startTimeOfDay: 0.7 },
  { name: 'Emerald Lagoon', subtitle: 'Neon Palms & High Tips', startTimeOfDay: 0.91 },
  { name: 'Downtown Core', subtitle: 'Express High-Fare Circuit', startTimeOfDay: 0.89 },
  { name: 'Monsoon Causeway', subtitle: 'Midnight Rain & Coach Drifts', startTimeOfDay: 0.09 },
  { name: 'Pelican Point', subtitle: 'Four-Way Neon Junctions', startTimeOfDay: 0.78 },
  { name: 'Saffron Palms', subtitle: 'Late-Night VIP Marathon', startTimeOfDay: 0.87 },
  { name: 'Bayfront Towers', subtitle: 'High-Speed Commuter Rush', startTimeOfDay: 0.95 },
  { name: 'Hurricane Alley', subtitle: 'Tropical Storm Endurance', startTimeOfDay: 0.05 },
  { name: 'Vice Citadel', subtitle: 'Level 25 Finale · Grand Metropolis', startTimeOfDay: 0.92 },
];

export const STAGES: StageConfig[] = LEVEL_CATALOG.map((meta, idx) => {
  const levelNum = idx + 1;
  const progress = idx / 24;
  const layout = createLevelTemplate(idx);
  // Scale required passenger fares cleanly from 2 on Level 1 up to 6 on Level 25
  const requiredFares = Math.min(6, 2 + Math.floor((idx + 2) / 5));

  return {
    id: `level-${String(levelNum).padStart(2, '0')}`,
    index: idx,
    name: meta.name,
    subtitle: `District ${String(levelNum).padStart(2, '0')}/25 · ${meta.subtitle}`,
    requiredFares,
    targetClearPct: 100,
    snowDepthMultiplier: Number((0.45 + progress * 0.65).toFixed(2)),
    baseSnowfall: Number((0.12 + progress * 0.65).toFixed(2)),
    startTimeOfDay: meta.startTimeOfDay,
    dayCycleSpeed: 1 / Math.max(75, 125 - idx * 2),
    hasIcePatches: levelNum >= 5,
    spawn: layout.spawn,
    roads: layout.roads,
    stops: layout.stops,
    drifts: layout.drifts,
    cabins: layout.cabins,
    lamps: layout.lamps,
    parTimeSec: Math.round(95 + requiredFares * 18 + progress * 35),
    timeLimitSec: 300,
    rewardBonus: Math.round(135 + idx * 26 + (levelNum === 25 ? 320 : 0)),
  };
});
