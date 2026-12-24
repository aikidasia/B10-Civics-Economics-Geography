import type { LevelConfig, StreamPoint } from './types';

export const MAP_SIZE = 40; // world units (-20 to +20)
export const HALF_MAP = MAP_SIZE / 2;
export const METERS_PER_UNIT = 32.0; // 40 units = 1,280m national park quad sector
export const ELEV_SCALE_Y = 0.068; // 100m rise = 6.8 world units

function gauss(x: number, z: number, cx: number, cz: number, rx: number, rz: number, h: number): number {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return h * Math.exp(-(dx * dx + dz * dz));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Distance from point (x, z) to polyline streamPath */
export function distanceToStream(
  x: number,
  z: number,
  streamPath: StreamPoint[],
): { dist: number; width: number; deep: boolean; closestX: number; closestZ: number } {
  if (streamPath.length < 2) {
    return { dist: 999, width: 0, deep: false, closestX: x, closestZ: z };
  }
  let bestDist = 999;
  let bestWidth = 0;
  let bestDeep = false;
  let bestX = x;
  let bestZ = z;

  for (let i = 0; i < streamPath.length - 1; i++) {
    const a = streamPath[i];
    const b = streamPath[i + 1];
    const vx = b.x - a.x;
    const vz = b.z - a.z;
    const lenSq = vx * vx + vz * vz;
    let t = 0;
    if (lenSq > 1e-6) {
      t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / lenSq));
    }
    const px = a.x + vx * t;
    const pz = a.z + vz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < bestDist) {
      bestDist = d;
      bestWidth = a.width + (b.width - a.width) * t;
      bestDeep = t < 0.5 ? a.deep : b.deep;
      bestX = px;
      bestZ = pz;
    }
  }
  return { dist: bestDist, width: bestWidth, deep: bestDeep, closestX: bestX, closestZ: bestZ };
}

// Level 1: Pine Ridge Switchbacks
// Clear concentric peak in NE, steep central escarpment between Trailhead (SW) and Helipad (NE).
// Gentle western & southern shoulders allow classic switchbacks <= 12% grade.
const level1Stream: StreamPoint[] = [
  { x: 16.5, z: -15.0, width: 0.7, deep: false },
  { x: 14.0, z: -6.0, width: 0.9, deep: false },
  { x: 12.2, z: 3.5, width: 1.1, deep: false },
  { x: 11.0, z: 12.0, width: 1.25, deep: false },
  { x: 13.5, z: 19.5, width: 1.4, deep: false },
];

const LEVEL_1: LevelConfig = {
  id: 1,
  name: 'Pine Ridge Switchbacks',
  subtitle: 'Sector 01 • Ridge & Escarpment',
  brief: 'Plot an accessible trail (≤15% grade) from the Trailhead to the Summit Helipad. Avoid the sheer central cliff!',
  hint: 'Tightly packed contour lines mark a sheer cliff. Wind across contours in switchbacks to keep slope gentle.',
  maxGrade: 15,
  budgetMeters: 1550,
  baseElevation: 100,
  contourInterval: 10,
  floodElevation: 112,
  trailhead: { x: -13.5, z: 12.5 },
  helipad: { x: 4.5, z: -10.5 },
  fordZones: [],
  scenicSpots: [
    { x: -10.0, z: -6.0, radius: 2.8, label: 'West Overlook' },
  ],
  labels: [
    { x: 5.0, z: -14.8, text: 'PINE SUMMIT', subtext: '252m', kind: 'peak' },
    { x: -3.2, z: 1.5, text: 'SHEER ESCARPMENT', subtext: 'Tight Contours', kind: 'cliff' },
    { x: 13.5, z: 6.0, text: 'EAST CREEK', subtext: 'V-Valley', kind: 'valley' },
  ],
  streamPath: level1Stream,
  getElevation(x: number, z: number): number {
    // Broad summit plateau in the north-east
    let h = 104;
    // Gentle southwest-to-northeast rise
    h += smoothstep(16, -15, z) * 28;
    // Main Pine Summit dome (concentric loops around (4.5, -11.5))
    h += gauss(x, z, 4.5, -11.5, 12.2, 10.2, 82);
    // Secondary western shoulder for gentle switchbacks
    h += gauss(x, z, -10.5, -5.5, 10.5, 10.5, 24);
    // Steep central cliff escarpment directly blocking straight SW -> NE route (>26% grade!)
    const cliffAxis = (x + 2.5) * 0.65 - (z - 1.5) * 0.76;
    const cliffMask = Math.exp(-Math.pow((x + 2.5) / 7.2, 2) - Math.pow((z - 1.5) / 5.5, 2));
    h += smoothstep(-1.1, 1.1, cliffAxis) * 68 * cliffMask;
    // Carve subtle V-shaped eastern valley around stream
    const st = distanceToStream(x, z, level1Stream);
    h -= 24 * Math.exp(-(st.dist * st.dist) / 14.0);
    // Gentle organic undulation
    h += 2.0 * Math.sin(x * 0.24) * Math.cos(z * 0.22);
    return Math.max(96, h);
  },
};

// Level 2: Cedar Creek Gorge
// Prominent V-shaped valley stream splitting the map with upstream-pointing V-contours!
// East canyon wall is a sheer cliff; West slope is gentler. Two timber ford zones cross the creek.
const level2Stream: StreamPoint[] = [
  { x: -16.0, z: -18.5, width: 0.9, deep: false },
  { x: -9.5, z: -11.0, width: 1.15, deep: false },
  { x: -3.0, z: -3.0, width: 1.4, deep: true },
  { x: 2.5, z: 4.5, width: 1.55, deep: true },
  { x: 7.5, z: 12.0, width: 1.7, deep: true },
  { x: 11.5, z: 19.5, width: 1.85, deep: true },
];

const LEVEL_2: LevelConfig = {
  id: 2,
  name: 'Cedar Creek Gorge',
  subtitle: 'Sector 02 • V-Valley & Bridge Crossing',
  brief: 'Cross Cedar Creek at a marked shallow Ford Zone (auto-builds a timber bridge), then climb to the East Ridge Helipad.',
  hint: 'Contour V-shapes point upstream! Cross the creek at a shallow Ford Zone to avoid swift deep currents.',
  maxGrade: 15,
  budgetMeters: 1750,
  baseElevation: 100,
  contourInterval: 10,
  floodElevation: 118,
  trailhead: { x: -13.5, z: 13.5 },
  helipad: { x: 12.5, z: -11.5 },
  fordZones: [
    { x: -7.5, z: -8.5, radius: 2.8, label: 'Upper Ford' },
    { x: 1.0, z: 2.4, radius: 2.6, label: 'Lower Ford' },
  ],
  scenicSpots: [
    { x: -11.5, z: -2.0, radius: 2.7, label: 'Canyon Overlook' },
  ],
  labels: [
    { x: 12.5, z: -15.5, text: 'CEDAR PEAK', subtext: '278m', kind: 'peak' },
    { x: 10.5, z: 1.5, text: 'GORGE WALL', subtext: 'Sheer Cliff', kind: 'cliff' },
    { x: -2.5, z: -2.5, text: 'CEDAR CREEK', subtext: 'V Points Upstream', kind: 'valley' },
  ],
  streamPath: level2Stream,
  getElevation(x: number, z: number): number {
    let h = 112;
    // General slope rising toward North-West and North-East
    h += smoothstep(18, -18, z) * 54;
    // East Cedar Peak
    h += gauss(x, z, 12.5, -11.5, 10.8, 9.8, 94);
    // West forested bluff
    h += gauss(x, z, -12.5, -4.0, 9.8, 11.2, 58);
    // Steep gorge cliff along eastern mid-slope
    const cliffStep = smoothstep(5.5, 8.8, x) * Math.exp(-Math.pow((z - 1.5) / 6.5, 2));
    h += cliffStep * 68;
    // Deep V-shaped stream valley carved along Cedar Creek
    const st = distanceToStream(x, z, level2Stream);
    // V-shaped notch (linear abs-like valley profile for crisp upstream V contours!)
    const vNotch = 44 * Math.exp(-st.dist / 4.4);
    h -= vNotch;
    h += 2.0 * Math.cos(x * 0.22 + z * 0.18);
    return Math.max(95, h);
  },
};

// Level 3: Twin Peaks Storm Pass
// Two concentric peaks separated by a high saddle pass, with a low flood-prone creek basin.
// Mid-test Heavy Rain shift tests low-valley washout (<128m) and steep cliff boulder hazards!
const level3Stream: StreamPoint[] = [
  { x: -19.0, z: 12.5, width: 1.2, deep: false },
  { x: -9.0, z: 10.5, width: 1.45, deep: true },
  { x: 0.5, z: 12.0, width: 1.65, deep: true },
  { x: 10.5, z: 13.5, width: 1.8, deep: true },
  { x: 19.5, z: 15.0, width: 1.9, deep: true },
];

const LEVEL_3: LevelConfig = {
  id: 3,
  name: 'Twin Peaks Storm Pass',
  subtitle: 'Sector 03 • Saddle Pass & Weather Shift',
  brief: 'Thread the mountain saddle between Twin Peaks to the Summit Helipad. A spring storm will hit mid-hike—stay above the 128m flood line!',
  hint: 'Concentric loops mark Twin Peaks; the hourglass contour between them is a Saddle Pass. Avoid low valley floors (<128m) in rain!',
  maxGrade: 14,
  budgetMeters: 1950,
  baseElevation: 100,
  contourInterval: 10,
  floodElevation: 128,
  autoStormAtProgress: 0.36,
  trailhead: { x: -14.5, z: 6.0 },
  helipad: { x: 13.5, z: -12.0 },
  fordZones: [
    { x: -10.5, z: 10.8, radius: 2.5, label: 'Basin Bridge' },
  ],
  scenicSpots: [
    { x: 0.0, z: -3.5, radius: 3.0, label: 'Saddle Lookout' },
  ],
  labels: [
    { x: -8.5, z: -12.0, text: 'WEST PEAK', subtext: '318m', kind: 'peak' },
    { x: 13.5, z: -15.5, text: 'EAST SUMMIT', subtext: '304m', kind: 'peak' },
    { x: 0.0, z: -4.0, text: 'STORM SADDLE', subtext: 'Pass ~215m', kind: 'saddle' },
    { x: 2.0, z: 12.2, text: 'FLOOD BASIN', subtext: 'Washout <128m', kind: 'valley' },
  ],
  streamPath: level3Stream,
  getElevation(x: number, z: number): number {
    let h = 114;
    // Broad northern alpine massif
    h += smoothstep(14, -14, z) * 52;
    // West Peak (tall concentric loops)
    h += gauss(x, z, -8.5, -11.5, 8.2, 7.6, 146);
    // East Summit Peak (helipad peak)
    h += gauss(x, z, 13.0, -11.5, 9.2, 8.2, 132);
    // High saddle ridge connecting the twin peaks
    h += gauss(x, z, 1.5, -5.0, 9.0, 6.5, 48);
    // Sheer south-east rock cliff below East Summit
    const seCliff = smoothstep(4.5, 8.5, x) * Math.exp(-Math.pow((z - 3.5) / 4.8, 2));
    h += seCliff * 56;
    // Low flood-prone valley along the southern creek
    const st = distanceToStream(x, z, level3Stream);
    h -= 32 * Math.exp(-st.dist / 3.8);
    h += 2.0 * Math.sin(x * 0.25) * Math.cos(z * 0.25);
    return Math.max(96, h);
  },
};

export const LEVELS: LevelConfig[] = [LEVEL_1, LEVEL_2, LEVEL_3];

export function getLevelById(id: number): LevelConfig {
  return LEVELS.find((l) => l.id === id) ?? LEVELS[0];
}

export function elevationToWorldY(elevationMeters: number, baseElevation: number): number {
  return Math.max(0, (elevationMeters - baseElevation) * ELEV_SCALE_Y);
}
