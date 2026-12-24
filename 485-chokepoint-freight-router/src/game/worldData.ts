import { ChokepointId, ChokepointState, PortDef, PortId, RouteDef, StormZoneId, StormZoneState } from '../types';

export const MAP_LON_MIN = -180;
export const MAP_LON_MAX = 180;
export const MAP_LAT_MIN = -60;
export const MAP_LAT_MAX = 74;

/** Convert geographic [lon, lat] into normalized [0..1, 0..1] map coordinates. */
export function lonLatToNorm(lon: number, lat: number): { nx: number; ny: number } {
  const nx = (lon - MAP_LON_MIN) / (MAP_LON_MAX - MAP_LON_MIN);
  const ny = (MAP_LAT_MAX - lat) / (MAP_LAT_MAX - MAP_LAT_MIN);
  return { nx, ny };
}

export const PORTS: Record<PortId, PortDef> = {
  los_angeles: { id: 'los_angeles', name: 'Los Angeles', code: 'USLAX', region: 'N. America (W)', lon: -118.2, lat: 33.7 },
  new_york: { id: 'new_york', name: 'New York', code: 'USNYC', region: 'N. America (E)', lon: -74.0, lat: 40.7 },
  santos: { id: 'santos', name: 'Santos', code: 'BRSSZ', region: 'S. America', lon: -46.3, lat: -23.9 },
  rotterdam: { id: 'rotterdam', name: 'Rotterdam', code: 'NLRTM', region: 'Europe', lon: 4.5, lat: 51.9 },
  jebel_ali: { id: 'jebel_ali', name: 'Jebel Ali', code: 'AEJEA', region: 'Middle East', lon: 55.1, lat: 25.0 },
  singapore: { id: 'singapore', name: 'Singapore', code: 'SGSIN', region: 'SE Asia', lon: 103.8, lat: 1.3 },
  shanghai: { id: 'shanghai', name: 'Shanghai', code: 'CNSHA', region: 'East Asia', lon: 121.5, lat: 31.2 },
};

export function createInitialChokepoints(): Record<ChokepointId, ChokepointState> {
  return {
    panama: {
      id: 'panama',
      name: 'Panama Canal',
      lon: -79.7,
      lat: 9.1,
      baseFeeK: 45,
      normalDraftM: 15.5,
      lowWaterDraftM: 12.0,
      status: 'NORMAL',
      statusDaysLeft: 0,
      delayDays: 0,
      spotFeeK: 0,
      statusDetail: 'Gatun Lake nominal. Max draft 15.5m.',
    },
    suez: {
      id: 'suez',
      name: 'Suez Canal',
      lon: 32.3,
      lat: 30.5,
      baseFeeK: 65,
      normalDraftM: 20.0,
      lowWaterDraftM: 18.0,
      status: 'NORMAL',
      statusDaysLeft: 0,
      delayDays: 0,
      spotFeeK: 0,
      statusDetail: 'Convoy transit clear. Normal fees.',
    },
    malacca: {
      id: 'malacca',
      name: 'Strait of Malacca',
      lon: 101.2,
      lat: 2.5,
      baseFeeK: 15,
      normalDraftM: 22.0,
      lowWaterDraftM: 20.0,
      status: 'NORMAL',
      statusDaysLeft: 0,
      delayDays: 0,
      spotFeeK: 0,
      statusDetail: 'Traffic separation scheme clear.',
    },
    hormuz: {
      id: 'hormuz',
      name: 'Strait of Hormuz',
      lon: 56.3,
      lat: 26.6,
      baseFeeK: 25,
      normalDraftM: 22.0,
      lowWaterDraftM: 20.0,
      status: 'NORMAL',
      statusDaysLeft: 0,
      delayDays: 0,
      spotFeeK: 0,
      statusDetail: 'Persian Gulf lane operating normally.',
    },
  };
}

export function createInitialStorms(): Record<StormZoneId, StormZoneState> {
  return {
    south_china_sea: {
      id: 'south_china_sea',
      name: 'South China Typhoon',
      lon: 115.5,
      lat: 16.5,
      radiusDeg: 10,
      active: false,
      daysLeft: 0,
      extraFuelK: 22,
      delayDays: 3,
    },
    north_atlantic: {
      id: 'north_atlantic',
      name: 'N. Atlantic Cyclone',
      lon: -38.0,
      lat: 43.0,
      radiusDeg: 12,
      active: false,
      daysLeft: 0,
      extraFuelK: 20,
      delayDays: 2.5,
    },
    cape_horn_seas: {
      id: 'cape_horn_seas',
      name: 'Drake Passage Gale',
      lon: -67.0,
      lat: -56.5,
      radiusDeg: 10,
      active: false,
      daysLeft: 0,
      extraFuelK: 26,
      delayDays: 3.5,
    },
    indian_monsoon: {
      id: 'indian_monsoon',
      name: 'Indian Ocean Storm',
      lon: 74.0,
      lat: 7.0,
      radiusDeg: 11,
      active: false,
      daysLeft: 0,
      extraFuelK: 19,
      delayDays: 2.5,
    },
  };
}

/**
 * Base sea-lane corridor catalog. Each route can be traversed forward or reversed
 * (getRoutesBetween generates the reversed polyline automatically).
 */
const BASE_ROUTES: RouteDef[] = [
  // 1. Shanghai <-> Rotterdam
  {
    id: 'sha_rtm_suez',
    from: 'shanghai',
    to: 'rotterdam',
    name: 'Malacca–Suez Express',
    baseDays: 14,
    baseFuelK: 52,
    chokepoints: ['malacca', 'suez'],
    stormZones: ['south_china_sea', 'indian_monsoon'],
    waypoints: [
      [121.5, 31.2], [122.0, 22.0], [114.5, 11.0], [103.8, 1.3],
      [98.0, 5.5], [80.0, 5.5], [60.0, 12.0], [43.5, 12.6],
      [38.0, 22.0], [32.3, 30.5], [15.0, 35.5], [-5.5, 36.0],
      [-10.0, 44.0], [-4.0, 49.5], [4.5, 51.9],
    ],
  },
  {
    id: 'sha_rtm_cape',
    from: 'shanghai',
    to: 'rotterdam',
    name: 'Cape of Good Hope Detour',
    baseDays: 22,
    baseFuelK: 86,
    chokepoints: ['malacca'],
    stormZones: ['south_china_sea', 'indian_monsoon'],
    waypoints: [
      [121.5, 31.2], [122.0, 22.0], [114.5, 11.0], [103.8, 1.3],
      [94.0, 2.0], [72.0, -10.0], [45.0, -28.0], [20.0, -36.0],
      [8.0, -24.0], [-14.0, 0.0], [-18.5, 22.0], [-11.5, 42.0],
      [-4.0, 49.5], [4.5, 51.9],
    ],
  },
  {
    id: 'sha_rtm_lombok',
    from: 'shanghai',
    to: 'rotterdam',
    name: 'Lombok–Cape Bypass',
    baseDays: 25,
    baseFuelK: 96,
    chokepoints: [],
    stormZones: ['south_china_sea'],
    waypoints: [
      [121.5, 31.2], [123.5, 19.0], [119.0, 2.0], [115.8, -8.8],
      [100.0, -16.0], [65.0, -26.0], [20.0, -36.5], [8.0, -24.0],
      [-14.0, 0.0], [-18.5, 22.0], [-11.5, 42.0], [-4.0, 49.5], [4.5, 51.9],
    ],
  },

  // 2. Shanghai <-> New York
  {
    id: 'sha_nyc_panama',
    from: 'shanghai',
    to: 'new_york',
    name: 'Trans-Pacific–Panama',
    baseDays: 16,
    baseFuelK: 64,
    chokepoints: ['panama'],
    stormZones: [],
    waypoints: [
      [121.5, 31.2], [142.0, 34.0], [179.0, 32.0], [-179.0, 32.0],
      [-135.0, 24.0], [-102.0, 14.0], [-79.7, 9.1], [-77.0, 18.0],
      [-72.0, 28.0], [-74.0, 40.7],
    ],
  },
  {
    id: 'sha_nyc_suez',
    from: 'shanghai',
    to: 'new_york',
    name: 'Malacca–Suez–Atlantic',
    baseDays: 19,
    baseFuelK: 72,
    chokepoints: ['malacca', 'suez'],
    stormZones: ['south_china_sea', 'north_atlantic'],
    waypoints: [
      [121.5, 31.2], [114.5, 11.0], [103.8, 1.3], [80.0, 5.5],
      [43.5, 12.6], [32.3, 30.5], [15.0, 35.5], [-5.5, 36.0],
      [-35.0, 38.0], [-60.0, 39.0], [-74.0, 40.7],
    ],
  },
  {
    id: 'sha_nyc_horn',
    from: 'shanghai',
    to: 'new_york',
    name: 'Cape Horn Southern Detour',
    baseDays: 26,
    baseFuelK: 102,
    chokepoints: [],
    stormZones: ['cape_horn_seas'],
    waypoints: [
      [121.5, 31.2], [150.0, 12.0], [179.0, -18.0], [-179.0, -18.0],
      [-125.0, -40.0], [-82.0, -54.0], [-67.0, -57.5], [-50.0, -40.0],
      [-33.0, -10.0], [-48.0, 15.0], [-66.0, 31.0], [-74.0, 40.7],
    ],
  },

  // 3. Los Angeles <-> Rotterdam
  {
    id: 'lax_rtm_panama',
    from: 'los_angeles',
    to: 'rotterdam',
    name: 'Panama–Atlantic Corridor',
    baseDays: 13,
    baseFuelK: 50,
    chokepoints: ['panama'],
    stormZones: ['north_atlantic'],
    waypoints: [
      [-118.2, 33.7], [-110.0, 20.0], [-92.0, 11.0], [-79.7, 9.1],
      [-74.0, 18.0], [-56.0, 29.0], [-28.0, 42.0], [-7.0, 48.5], [4.5, 51.9],
    ],
  },
  {
    id: 'lax_rtm_horn',
    from: 'los_angeles',
    to: 'rotterdam',
    name: 'Cape Horn Detour',
    baseDays: 23,
    baseFuelK: 88,
    chokepoints: [],
    stormZones: ['cape_horn_seas'],
    waypoints: [
      [-118.2, 33.7], [-112.0, 10.0], [-95.0, -22.0], [-80.0, -52.0],
      [-67.0, -57.5], [-50.0, -40.0], [-32.0, -8.0], [-22.0, 20.0],
      [-12.0, 42.0], [-4.0, 49.5], [4.5, 51.9],
    ],
  },

  // 4. Los Angeles <-> New York
  {
    id: 'lax_nyc_panama',
    from: 'los_angeles',
    to: 'new_york',
    name: 'Panama Canal Direct',
    baseDays: 9,
    baseFuelK: 34,
    chokepoints: ['panama'],
    stormZones: [],
    waypoints: [
      [-118.2, 33.7], [-110.0, 20.0], [-92.0, 11.0], [-79.7, 9.1],
      [-77.0, 18.5], [-72.5, 29.0], [-74.0, 40.7],
    ],
  },
  {
    id: 'lax_nyc_horn',
    from: 'los_angeles',
    to: 'new_york',
    name: 'Cape Horn Bypass',
    baseDays: 21,
    baseFuelK: 78,
    chokepoints: [],
    stormZones: ['cape_horn_seas'],
    waypoints: [
      [-118.2, 33.7], [-112.0, 10.0], [-95.0, -22.0], [-80.0, -52.0],
      [-67.0, -57.5], [-50.0, -40.0], [-33.0, -10.0], [-48.0, 15.0],
      [-66.0, 31.0], [-74.0, 40.7],
    ],
  },

  // 5. Santos <-> Shanghai
  {
    id: 'ssz_sha_cape_malacca',
    from: 'santos',
    to: 'shanghai',
    name: 'Cape–Malacca Corridor',
    baseDays: 19,
    baseFuelK: 72,
    chokepoints: ['malacca'],
    stormZones: ['south_china_sea'],
    waypoints: [
      [-46.3, -23.9], [-20.0, -31.0], [18.5, -36.0], [52.0, -25.0],
      [84.0, -8.0], [99.0, 4.0], [103.8, 1.3], [114.5, 11.0],
      [122.0, 22.0], [121.5, 31.2],
    ],
  },
  {
    id: 'ssz_sha_lombok',
    from: 'santos',
    to: 'shanghai',
    name: 'Cape–Lombok Bypass',
    baseDays: 22,
    baseFuelK: 82,
    chokepoints: [],
    stormZones: ['south_china_sea'],
    waypoints: [
      [-46.3, -23.9], [-20.0, -31.0], [18.5, -36.0], [60.0, -26.0],
      [98.0, -17.0], [115.8, -8.8], [119.0, 2.0], [123.5, 19.0], [121.5, 31.2],
    ],
  },
  {
    id: 'ssz_sha_panama',
    from: 'santos',
    to: 'shanghai',
    name: 'Panama Trans-Pacific',
    baseDays: 18,
    baseFuelK: 68,
    chokepoints: ['panama'],
    stormZones: [],
    waypoints: [
      [-46.3, -23.9], [-32.0, -6.0], [-48.0, 8.0], [-70.0, 14.0],
      [-79.7, 9.1], [-105.0, 15.0], [-142.0, 25.0], [-179.0, 31.0],
      [179.0, 31.0], [142.0, 33.0], [121.5, 31.2],
    ],
  },

  // 6. Jebel Ali <-> Rotterdam
  {
    id: 'jea_rtm_suez',
    from: 'jebel_ali',
    to: 'rotterdam',
    name: 'Hormuz–Suez Express',
    baseDays: 10,
    baseFuelK: 38,
    chokepoints: ['hormuz', 'suez'],
    stormZones: [],
    waypoints: [
      [55.1, 25.0], [56.3, 26.6], [60.0, 22.0], [54.0, 14.0],
      [43.5, 12.6], [38.0, 22.0], [32.3, 30.5], [15.0, 35.5],
      [-5.5, 36.0], [-10.0, 44.0], [-4.0, 49.5], [4.5, 51.9],
    ],
  },
  {
    id: 'jea_rtm_cape',
    from: 'jebel_ali',
    to: 'rotterdam',
    name: 'Hormuz–Cape of Good Hope',
    baseDays: 19,
    baseFuelK: 74,
    chokepoints: ['hormuz'],
    stormZones: ['indian_monsoon'],
    waypoints: [
      [55.1, 25.0], [56.3, 26.6], [61.0, 18.0], [52.0, -5.0],
      [42.0, -26.0], [20.0, -36.0], [8.0, -24.0], [-14.0, 0.0],
      [-18.5, 22.0], [-11.5, 42.0], [-4.0, 49.5], [4.5, 51.9],
    ],
  },

  // 7. Jebel Ali <-> Shanghai
  {
    id: 'jea_sha_malacca',
    from: 'jebel_ali',
    to: 'shanghai',
    name: 'Hormuz–Malacca Direct',
    baseDays: 11,
    baseFuelK: 42,
    chokepoints: ['hormuz', 'malacca'],
    stormZones: ['indian_monsoon', 'south_china_sea'],
    waypoints: [
      [55.1, 25.0], [56.3, 26.6], [64.0, 19.0], [76.0, 6.0],
      [96.0, 5.5], [103.8, 1.3], [114.5, 11.0], [122.0, 22.0], [121.5, 31.2],
    ],
  },
  {
    id: 'jea_sha_lombok',
    from: 'jebel_ali',
    to: 'shanghai',
    name: 'Hormuz–Lombok Bypass',
    baseDays: 15,
    baseFuelK: 58,
    chokepoints: ['hormuz'],
    stormZones: ['indian_monsoon'],
    waypoints: [
      [55.1, 25.0], [56.3, 26.6], [66.0, 15.0], [82.0, -5.0],
      [104.0, -12.0], [115.8, -8.8], [119.0, 2.0], [123.5, 19.0], [121.5, 31.2],
    ],
  },

  // 8. Singapore <-> New York
  {
    id: 'sin_nyc_suez',
    from: 'singapore',
    to: 'new_york',
    name: 'Suez–Atlantic Direct',
    baseDays: 16,
    baseFuelK: 60,
    chokepoints: ['malacca', 'suez'],
    stormZones: ['indian_monsoon', 'north_atlantic'],
    waypoints: [
      [103.8, 1.3], [98.0, 5.5], [80.0, 5.5], [60.0, 12.0],
      [43.5, 12.6], [38.0, 22.0], [32.3, 30.5], [15.0, 35.5],
      [-5.5, 36.0], [-35.0, 38.0], [-60.0, 39.0], [-74.0, 40.7],
    ],
  },
  {
    id: 'sin_nyc_cape',
    from: 'singapore',
    to: 'new_york',
    name: 'Cape of Good Hope Detour',
    baseDays: 23,
    baseFuelK: 88,
    chokepoints: [],
    stormZones: [],
    waypoints: [
      [103.8, 1.3], [96.0, -5.0], [66.0, -24.0], [20.0, -36.0],
      [2.0, -18.0], [-25.0, 5.0], [-52.0, 25.0], [-74.0, 40.7],
    ],
  },

  // 9. Rotterdam <-> New York
  {
    id: 'rtm_nyc_north',
    from: 'rotterdam',
    to: 'new_york',
    name: 'North Atlantic Great Circle',
    baseDays: 8,
    baseFuelK: 30,
    chokepoints: [],
    stormZones: ['north_atlantic'],
    waypoints: [
      [4.5, 51.9], [-5.0, 49.5], [-26.0, 47.0], [-50.0, 44.0], [-74.0, 40.7],
    ],
  },
  {
    id: 'rtm_nyc_south',
    from: 'rotterdam',
    to: 'new_york',
    name: 'Azores Fair-Weather Lane',
    baseDays: 10.5,
    baseFuelK: 39,
    chokepoints: [],
    stormZones: [],
    waypoints: [
      [4.5, 51.9], [-7.0, 48.0], [-16.0, 38.0], [-36.0, 32.0], [-58.0, 34.0], [-74.0, 40.7],
    ],
  },
];

export const ROUTE_PAIRS: [PortId, PortId][] = [
  ['shanghai', 'rotterdam'],
  ['rotterdam', 'shanghai'],
  ['shanghai', 'new_york'],
  ['new_york', 'shanghai'],
  ['los_angeles', 'rotterdam'],
  ['rotterdam', 'los_angeles'],
  ['los_angeles', 'new_york'],
  ['new_york', 'los_angeles'],
  ['santos', 'shanghai'],
  ['shanghai', 'santos'],
  ['jebel_ali', 'rotterdam'],
  ['rotterdam', 'jebel_ali'],
  ['jebel_ali', 'shanghai'],
  ['shanghai', 'jebel_ali'],
  ['singapore', 'new_york'],
  ['new_york', 'singapore'],
  ['rotterdam', 'new_york'],
  ['new_york', 'rotterdam'],
];

/** Return all maritime corridors between `from` and `to` (reversing waypoints when needed). */
export function getRoutesBetween(from: PortId, to: PortId): RouteDef[] {
  const results: RouteDef[] = [];
  for (const r of BASE_ROUTES) {
    if (r.from === from && r.to === to) {
      results.push(r);
    } else if (r.from === to && r.to === from) {
      results.push({
        ...r,
        id: `${r.id}_rev`,
        from,
        to,
        waypoints: [...r.waypoints].reverse(),
      });
    }
  }
  return results;
}

/**
 * Simplified Natural Earth-style world landmass polygons ([lon, lat][])
 * for crisp tactical vector continent rendering with exact coastal geography.
 */
export const CONTINENT_POLYGONS: [number, number][][] = [
  // North & Central America
  [
    [-166, 65], [-162, 70], [-140, 70], [-124, 69], [-108, 68], [-94, 63],
    [-82, 62], [-78, 52], [-64, 58], [-55, 52], [-60, 46], [-67, 45],
    [-70, 42], [-74, 40], [-76, 35], [-81, 30], [-80, 25], [-83, 29],
    [-90, 29], [-97, 26], [-97, 20], [-90, 21], [-87, 21], [-88, 16],
    [-83, 15], [-83, 10], [-79, 9], [-78, 8], [-82, 8], [-86, 11],
    [-92, 15], [-105, 19], [-110, 24], [-114, 31], [-118, 34], [-123, 38],
    [-125, 48], [-131, 54], [-140, 60], [-152, 60], [-162, 55], [-166, 60],
  ],
  // Greenland
  [
    [-52, 60], [-42, 60], [-36, 66], [-22, 70], [-18, 74], [-42, 74], [-58, 72], [-54, 65],
  ],
  // Cuba
  [[-85, 22], [-79, 23], [-74, 20], [-77, 20], [-82, 22]],
  // South America
  [
    [-78, 9], [-72, 12], [-62, 10], [-52, 5], [-49, 0], [-35, -6],
    [-38, -14], [-40, -22], [-48, -26], [-53, -34], [-60, -39], [-65, -44],
    [-68, -54], [-72, -55], [-75, -48], [-72, -36], [-71, -20], [-81, -5],
    [-79, 2], [-78, 8],
  ],
  // Europe (mainland)
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [6, 53], [9, 54],
    [10, 57], [12, 55], [19, 54], [24, 57], [28, 60], [21, 61], [24, 65],
    [18, 69], [28, 71], [40, 67], [58, 69], [60, 56], [48, 46], [40, 44],
    [30, 46], [28, 41], [23, 40], [23, 37], [19, 40], [16, 40], [18, 41],
    [13, 45], [9, 44], [5, 43], [3, 42], [-5, 36],
  ],
  // Great Britain
  [[-6, 50], [-5, 55], [-3, 58], [-1, 58], [2, 52], [1, 51], [-4, 50]],
  // Ireland
  [[-10, 52], [-9, 55], [-6, 55], [-6, 52]],
  // Iceland
  [[-24, 64], [-22, 66], [-14, 66], [-14, 64]],
  // Africa
  [
    [-6, 36], [10, 37], [11, 33], [20, 32], [32, 31], [33, 28], [40, 18],
    [43, 12], [51, 12], [49, 4], [40, -5], [40, -15], [35, -24], [28, -33],
    [19, -35], [15, -26], [12, -16], [13, -6], [9, 4], [2, 6], [-8, 5],
    [-16, 12], [-17, 15], [-16, 22], [-10, 31],
  ],
  // Madagascar
  [[44, -25], [47, -25], [50, -15], [49, -12], [44, -18]],
  // Arabia & Middle East + Eurasia
  [
    [27, 41], [36, 41], [41, 41], [48, 46], [60, 56], [66, 68], [88, 72],
    [115, 72], [140, 71], [172, 66], [162, 58], [156, 51], [142, 54],
    [135, 44], [129, 35], [126, 38], [121, 39], [119, 34], [122, 31],
    [120, 24], [114, 22], [108, 21], [109, 12], [104, 10], [101, 13],
    [100, 6], [104, 1.5], [101, 3], [98, 8], [97, 16], [91, 22],
    [85, 20], [80, 13], [77, 8], [72, 21], [67, 25], [60, 25], [56, 26.8],
    [50, 30], [48, 29], [52, 24], [55.5, 25], [59, 22], [53, 16], [44, 13],
    [35, 29], [36, 36], [27, 37],
  ],
  // Sri Lanka
  [[80, 9], [82, 7], [81, 6], [79.5, 7.5]],
  // Japan
  [[130, 31], [133, 34], [138, 35], [141, 41], [145, 44], [141, 44], [139, 39], [135, 36], [130, 33]],
  // Taiwan
  [[120.5, 22], [122, 25], [121.5, 25], [120, 23]],
  // Philippines
  [[120, 18], [123, 18], [126, 8], [124, 6], [122, 10], [120, 14]],
  // Sumatra
  [[95, 5], [100, 3], [106, -6], [104, -6], [98, 1]],
  // Java
  [[106, -6.2], [114.5, -8.2], [114, -8.8], [106, -7.2]],
  // Borneo
  [[109, 1], [115, 5], [119, 5], [117, -3], [111, -3]],
  // Sulawesi
  [[119, 1], [125, 1.5], [122, -4], [119, -5]],
  // New Guinea
  [[132, -1], [141, -3], [150, -10], [146, -9], [137, -5]],
  // Australia
  [
    [114, -22], [122, -17], [131, -12], [136, -12], [142, -11], [146, -18],
    [153, -27], [150, -37], [141, -38], [131, -32], [122, -34], [115, -34], [113, -26],
  ],
  // New Zealand
  [[173, -35], [178, -38], [174, -42], [167, -46], [168, -44], [174, -39]],
];

/**
 * Sample a position and heading along a route polyline (handling antimeridian wraps cleanly).
 */
export function sampleRoutePosition(
  waypoints: [number, number][],
  t: number
): { lon: number; lat: number; headingRad: number } {
  const clamped = Math.max(0, Math.min(1, t));
  if (waypoints.length < 2) {
    return { lon: waypoints[0]?.[0] ?? 0, lat: waypoints[0]?.[1] ?? 0, headingRad: 0 };
  }

  // Compute segment lengths in normalized map space (excluding wrap jumps)
  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [lon1, lat1] = waypoints[i];
    const [lon2, lat2] = waypoints[i + 1];
    if (Math.abs(lon2 - lon1) > 180) {
      segLengths.push(0); // instant antimeridian wrap
      continue;
    }
    const a = lonLatToNorm(lon1, lat1);
    const b = lonLatToNorm(lon2, lat2);
    const len = Math.hypot(b.nx - a.nx, b.ny - a.ny);
    segLengths.push(len);
    totalLen += len;
  }

  let target = clamped * totalLen;
  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (len === 0) continue;
    if (target <= len || i === segLengths.length - 1) {
      const frac = len > 0 ? Math.max(0, Math.min(1, target / len)) : 0;
      const [lon1, lat1] = waypoints[i];
      const [lon2, lat2] = waypoints[i + 1];
      const lon = lon1 + (lon2 - lon1) * frac;
      const lat = lat1 + (lat2 - lat1) * frac;
      const a = lonLatToNorm(lon1, lat1);
      const b = lonLatToNorm(lon2, lat2);
      const headingRad = Math.atan2(b.ny - a.ny, b.nx - a.nx);
      return { lon, lat, headingRad };
    }
    target -= len;
  }

  const last = waypoints[waypoints.length - 1];
  return { lon: last[0], lat: last[1], headingRad: 0 };
}
