import type { AirportHub, FlightRequest, IdlDirection, ShiftConfig } from '../types';

export const HUBS: AirportHub[] = [
  { id: 'LHR', code: 'LHR', city: 'London', lat: 51.5, lon: -0.1, zoneLon: 0, utcOffset: 0 },
  { id: 'CAI', code: 'CAI', city: 'Cairo', lat: 30.0, lon: 31.2, zoneLon: 30, utcOffset: 2 },
  { id: 'DXB', code: 'DXB', city: 'Dubai', lat: 25.2, lon: 55.3, zoneLon: 60, utcOffset: 4 },
  { id: 'RGN', code: 'RGN', city: 'Yangon', lat: 16.8, lon: 96.1, zoneLon: 90, utcOffset: 6 },
  { id: 'HND', code: 'HND', city: 'Tokyo', lat: 35.6, lon: 139.7, zoneLon: 135, utcOffset: 9 },
  { id: 'SYD', code: 'SYD', city: 'Sydney', lat: -33.9, lon: 151.2, zoneLon: 150, utcOffset: 10 },
  { id: 'AKL', code: 'AKL', city: 'Auckland', lat: -36.8, lon: 174.8, zoneLon: 180, utcOffset: 12 },
  { id: 'HNL', code: 'HNL', city: 'Honolulu', lat: 21.3, lon: -157.8, zoneLon: -150, utcOffset: -10 },
  { id: 'SFO', code: 'SFO', city: 'San Francisco', lat: 37.7, lon: -122.4, zoneLon: -120, utcOffset: -8 },
  { id: 'JFK', code: 'JFK', city: 'New York', lat: 40.7, lon: -74.0, zoneLon: -75, utcOffset: -5 },
  { id: 'GIG', code: 'GIG', city: 'Rio de Janeiro', lat: -22.9, lon: -43.2, zoneLon: -45, utcOffset: -3 },
];

export const HUB_MAP: Record<string, AirportHub> = Object.fromEntries(HUBS.map((h) => [h.id, h]));

// Map projection: left edge = -30°W (mid-Atlantic), right edge = -30°W (+330°E).
// This places 0° London cleanly on the left, Asia in the center-left,
// the 180° International Date Line right down the middle of the Pacific (u = 210/360 = 0.5833),
// and the Americas cleanly on the right without splitting any continent!
export const MAP_LEFT_LON = -30;

export function lonToNormX(lon: number): number {
  let shifted = lon - MAP_LEFT_LON;
  while (shifted < 0) shifted += 360;
  while (shifted >= 360) shifted -= 360;
  return shifted / 360;
}

export function latToNormY(lat: number): number {
  // Clamp latitude to [-62, 76] for sleek world map framing
  const maxLat = 76;
  const minLat = -60;
  const clamped = Math.max(minLat, Math.min(maxLat, lat));
  return (maxLat - clamped) / (maxLat - minLat);
}

// 24 Time Zones ordered left-to-right matching MAP_LEFT_LON = -30° (-2h):
// UTC-2, UTC-1, UTC+0, UTC+1 ... UTC+12 | [IDL 180°] | UTC-11, UTC-10 ... UTC-3
export const ORDERED_ZONES: number[] = [
  -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
  -11, -10, -9, -8, -7, -6, -5, -4, -3,
];

export function formatUtcOffset(offset: number): string {
  if (offset === 0) return 'UTC±0';
  return offset > 0 ? `UTC+${offset}` : `UTC${offset}`;
}

export function formatLongitude(zoneLon: number): string {
  if (zoneLon === 0) return '0°';
  if (Math.abs(zoneLon) === 180) return '180°';
  return zoneLon > 0 ? `${zoneLon}°E` : `${Math.abs(zoneLon)}°W`;
}

export function formatHour(hour: number): string {
  const h = ((Math.round(hour) % 24) + 24) % 24;
  return `${h < 10 ? '0' : ''}${h}:00`;
}

const MONTH_DAYS = [
  'May 12', 'May 13', 'May 14', 'May 15', 'May 16', 'May 17', 'May 18', 'May 19', 'May 20',
];

export function formatDayIndex(dayIndex: number): string {
  const idx = Math.max(0, Math.min(MONTH_DAYS.length - 1, dayIndex + 2));
  return MONTH_DAYS[idx] ?? `May ${14 + dayIndex}`;
}

export interface ArrivalResult {
  arrHour: number;
  dayDelta: -1 | 0 | 1;
  rawDayDelta: number;
  idlCrossing: IdlDirection;
}

export function detectIdlCrossing(origin: AirportHub, dest: AirportHub): IdlDirection {
  // Check shortest great-circle longitude delta
  const directEast = ((dest.lon - origin.lon) + 360) % 360;
  const directWest = ((origin.lon - dest.lon) + 360) % 360;

  if (directEast <= directWest) {
    // Traveling Eastbound: crosses 180° if origin.lon > 0 and dest.lon < 0 (or sum crosses 180)
    if (origin.lon > 0 && dest.lon < 0 && origin.lon + directEast >= 180) {
      return 'east';
    }
  } else {
    // Traveling Westbound: crosses 180° if origin.lon < 0 and dest.lon > 0
    if (origin.lon < 0 && dest.lon > 0 && origin.lon - directWest <= -180) {
      return 'west';
    }
  }
  return 'none';
}

export function calculateArrival(
  origin: AirportHub,
  dest: AirportHub,
  depHour: number,
  durationHours: number,
): ArrivalResult {
  // Exact UTC math:
  // depUtc = depHour - origin.utcOffset
  // arrUtc = depUtc + durationHours
  // arrLocal = arrUtc + dest.utcOffset
  const arrLocalTotal = depHour - origin.utcOffset + durationHours + dest.utcOffset;
  const rawDayDelta = Math.floor(arrLocalTotal / 24);
  const arrHour = ((arrLocalTotal % 24) + 24) % 24;
  const dayDelta = Math.max(-1, Math.min(1, rawDayDelta)) as -1 | 0 | 1;
  const idlCrossing = detectIdlCrossing(origin, dest);
  return { arrHour, dayDelta, rawDayDelta, idlCrossing };
}

export function estimateFlightDuration(origin: AirportHub, dest: AirportHub): number {
  const dLat = (dest.lat - origin.lat) * Math.PI / 180;
  let dLonDeg = Math.abs(dest.lon - origin.lon);
  if (dLonDeg > 180) dLonDeg = 360 - dLonDeg;
  const dLon = dLonDeg * Math.PI / 180;
  const lat1 = origin.lat * Math.PI / 180;
  const lat2 = dest.lat * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(4, Math.min(15, Math.round(km / 830)));
}

export const SHIFTS: ShiftConfig[] = [
  {
    shiftNumber: 1,
    name: 'Pacific Dawn',
    targetFlights: 4,
    maxConcurrent: 2,
    spawnIntervalSec: 11,
    baseTimerSec: 65,
    vipChance: 0.0,
    idlChance: 0.5,
    hubPool: ['LHR', 'RGN', 'HND', 'SFO'],
  },
  {
    shiftNumber: 2,
    name: 'Meridian Rush',
    targetFlights: 5,
    maxConcurrent: 3,
    spawnIntervalSec: 10,
    baseTimerSec: 56,
    vipChance: 0.28,
    idlChance: 0.55,
    hubPool: ['LHR', 'RGN', 'HND', 'SFO', 'SYD', 'HNL', 'JFK'],
  },
  {
    shiftNumber: 3,
    name: 'Date Line Surge',
    targetFlights: 6,
    maxConcurrent: 3,
    spawnIntervalSec: 9,
    baseTimerSec: 48,
    vipChance: 0.35,
    idlChance: 0.65,
    hubPool: ['LHR', 'CAI', 'DXB', 'RGN', 'HND', 'SYD', 'AKL', 'HNL', 'SFO', 'JFK', 'GIG'],
  },
];

export function getShiftConfig(shiftNumber: number): ShiftConfig {
  if (shiftNumber <= SHIFTS.length) {
    return SHIFTS[shiftNumber - 1];
  }
  const extra = shiftNumber - SHIFTS.length;
  return {
    shiftNumber,
    name: `Global Ops ${shiftNumber}`,
    targetFlights: 6 + Math.min(4, extra),
    maxConcurrent: 4,
    spawnIntervalSec: Math.max(6.5, 9 - extra * 0.5),
    baseTimerSec: Math.max(36, 48 - extra * 2.5),
    vipChance: 0.38,
    idlChance: 0.68,
    hubPool: HUBS.map((h) => h.id),
  };
}

let callsignCounter = 104;

// Curated opening routes for Shift 1 so the player immediately experiences
// Yangon, Tokyo, London, and San Francisco + an iconic Date Line crossing!
const SHIFT_1_PRESETS: Array<{ o: string; d: string; dep: number; dur: number }> = [
  { o: 'RGN', d: 'LHR', dep: 10, dur: 11 }, // Yangon (+6) -> London (0), -6h + 11h = 15:00 Same Day
  { o: 'HND', d: 'SFO', dep: 18, dur: 10 }, // Tokyo (+9) -> SF (-8), East across IDL! 18 - 17 + 10 = 11:00 Same Day
  { o: 'SFO', d: 'HND', dep: 13, dur: 11 }, // SF (-8) -> Tokyo (+9), West across IDL! 13 + 17 + 11 = 17:00 Next Day
  { o: 'LHR', d: 'HND', dep: 11, dur: 12 }, // London (0) -> Tokyo (+9), +9h + 12h = 08:00 Next Day
];

export function createFlightRequest(
  shiftCfg: ShiftConfig,
  spawnIndex: number,
  rng: () => number = Math.random,
): FlightRequest {
  callsignCounter += 7;
  let origin: AirportHub;
  let dest: AirportHub;
  let depHour: number;
  let durationHours: number;
  let isVip = false;

  if (shiftCfg.shiftNumber === 1 && spawnIndex < SHIFT_1_PRESETS.length) {
    const p = SHIFT_1_PRESETS[spawnIndex];
    origin = HUB_MAP[p.o];
    dest = HUB_MAP[p.d];
    depHour = p.dep;
    durationHours = p.dur;
  } else {
    const pool = shiftCfg.hubPool.map((id) => HUB_MAP[id]);
    const wantIdl = rng() < shiftCfg.idlChance;
    let bestPair: [AirportHub, AirportHub] = [pool[0], pool[1]];

    for (let attempt = 0; attempt < 24; attempt++) {
      const a = pool[Math.floor(rng() * pool.length)];
      const b = pool[Math.floor(rng() * pool.length)];
      if (a.id === b.id) continue;
      const idl = detectIdlCrossing(a, b);
      bestPair = [a, b];
      if ((wantIdl && idl !== 'none') || (!wantIdl && idl === 'none')) {
        break;
      }
    }

    origin = bestPair[0];
    dest = bestPair[1];
    durationHours = estimateFlightDuration(origin, dest);
    isVip = spawnIndex > 0 && rng() < shiftCfg.vipChance;

    // Pick a departure hour that guarantees rawDayDelta is cleanly in {-1, 0, +1}
    const validHours: number[] = [];
    for (let h = 0; h < 24; h++) {
      const res = calculateArrival(origin, dest, h, durationHours);
      if (res.rawDayDelta >= -1 && res.rawDayDelta <= 1) {
        validHours.push(h);
      }
    }
    depHour = validHours.length > 0
      ? validHours[Math.floor(rng() * validHours.length)]
      : 12;
  }

  const calc = calculateArrival(origin, dest, depHour, durationHours);
  const maxTime = isVip ? Math.round(shiftCfg.baseTimerSec * 0.78) : shiftCfg.baseTimerSec;

  return {
    id: `flt_${Date.now()}_${callsignCounter}`,
    callsign: isVip ? `VIP-${callsignCounter}` : `DL-${callsignCounter}`,
    origin,
    dest,
    depDayIndex: 0,
    depHour,
    durationHours,
    expectedArrHour: calc.arrHour,
    expectedDayDelta: calc.dayDelta,
    idlCrossing: calc.idlCrossing,
    isVip,
    maxTime,
    timeLeft: maxTime,
  };
}

// Accurate simplified landmass polygons in [lon, lat] degrees (no polygon crosses -30°W)
export const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [
    [-168, 65], [-162, 70], [-140, 70], [-125, 70], [-105, 68], [-82, 66],
    [-64, 60], [-56, 52], [-66, 44], [-71, 41], [-76, 35], [-81, 25],
    [-84, 30], [-90, 29], [-97, 26], [-96, 19], [-88, 21], [-83, 10],
    [-78, 8], [-84, 9], [-92, 14], [-105, 20], [-112, 28], [-117, 32],
    [-124, 40], [-125, 49], [-136, 58], [-152, 60], [-165, 55], [-166, 61],
  ],
  // Greenland (kept west of -30°W seam cleanly)
  [
    [-68, 76], [-42, 76], [-32, 68], [-44, 60], [-53, 66], [-62, 72],
  ],
  // South America
  [
    [-78, 9], [-72, 11], [-62, 10], [-50, 1], [-35, -6], [-38, -14],
    [-42, -23], [-52, -33], [-64, -41], [-68, -54], [-74, -52], [-73, -38],
    [-71, -18], [-81, -5], [-79, 2],
  ],
  // Europe
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 58],
    [5, 61], [15, 69], [28, 71], [42, 67], [58, 68], [58, 52], [44, 46],
    [36, 46], [28, 41], [23, 37], [16, 40], [12, 44], [5, 43], [0, 39], [-5, 36],
  ],
  // UK & Ireland
  [
    [-6, 50], [-5, 55], [-3, 58], [1, 52], [-2, 50],
  ],
  // Africa
  [
    [-17, 15], [-13, 28], [-6, 36], [10, 37], [25, 32], [33, 31],
    [43, 12], [51, 11], [41, -2], [39, -15], [33, -26], [20, -35],
    [15, -26], [12, -6], [9, 4], [-7, 5], [-16, 11],
  ],
  // Madagascar
  [
    [44, -15], [50, -13], [47, -25], [43, -24],
  ],
  // Asia
  [
    [35, 36], [42, 42], [52, 46], [58, 52], [58, 68], [75, 72], [105, 75],
    [138, 72], [170, 66], [176, 62], [162, 55], [142, 54], [135, 44],
    [128, 36], [121, 39], [122, 31], [116, 22], [108, 16], [104, 10],
    [101, 14], [97, 16], [90, 22], [80, 10], [72, 21], [62, 25],
    [56, 26], [48, 30], [58, 22], [44, 13], [35, 29],
  ],
  // Japan
  [
    [130, 32], [136, 35], [141, 38], [144, 44], [140, 42], [137, 36], [131, 33],
  ],
  // Sumatra / Java / Borneo (Indonesia)
  [
    [96, 5], [105, -6], [114, -8], [118, -3], [117, 5], [109, 1], [102, 1],
  ],
  // Philippines
  [
    [120, 18], [125, 13], [126, 7], [122, 8], [120, 14],
  ],
  // Australia
  [
    [114, -22], [122, -17], [131, -12], [137, -15], [143, -11], [153, -27],
    [150, -37], [139, -36], [131, -32], [115, -34], [113, -26],
  ],
  // New Zealand
  [
    [167, -45], [173, -41], [178, -36], [174, -35], [170, -43],
  ],
];
