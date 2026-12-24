import type { ECState, HexCell, ScenarioDef } from './types';
import { hexKey } from './hexMath';

/** Convert odd-r offset (col, row) to pointy-top axial (q, r) */
function oddRToAxial(col: number, row: number): { q: number; r: number } {
  const q = col - Math.floor((row - (row & 1)) / 2);
  const r = row;
  return { q, r };
}

export const DISTRICT_COLORS: ReadonlyArray<{
  id: number;
  name: string;
  stroke: string;
  glow: string;
  bg: string;
}> = [
  { id: 0, name: 'Erase', stroke: '#64748B', glow: 'rgba(100,116,139,0.4)', bg: '#334155' },
  { id: 1, name: 'D1', stroke: '#38BDF8', glow: 'rgba(56,189,248,0.85)', bg: '#0284C7' },
  { id: 2, name: 'D2', stroke: '#FBBF24', glow: 'rgba(251,191,36,0.85)', bg: '#D97706' },
  { id: 3, name: 'D3', stroke: '#34D399', glow: 'rgba(52,211,153,0.85)', bg: '#059669' },
  { id: 4, name: 'D4', stroke: '#C084FC', glow: 'rgba(192,132,252,0.85)', bg: '#9333EA' },
  { id: 5, name: 'D5', stroke: '#FB7185', glow: 'rgba(251,113,133,0.85)', bg: '#E11D48' },
];

function buildHeartlandScenario(): ScenarioDef {
  // 6x6 = 36 hexes, 4 districts, total pop = 400k -> ideal 100k (+/- 5% = 95..105k)
  const popGrid = [
    [10, 11, 12, 12, 11, 10],
    [11, 12, 13, 13, 12, 10],
    [10, 12, 14, 14, 11, 10],
    [10, 11, 13, 13, 11, 10],
    [10, 11, 11, 11, 10, 10],
    [9,  10, 10, 10, 10, 10],
  ];
  // Sum check: row0=66, row1=71, row2=71, row3=68, row4=63, row5=59 -> total = 398k -> adjust two cells +1 -> 400k
  popGrid[5][0] = 10;
  popGrid[5][5] = 11;

  const blueGrid = [
    [0.64, 0.62, 0.54, 0.44, 0.38, 0.34],
    [0.66, 0.68, 0.58, 0.46, 0.36, 0.32],
    [0.60, 0.65, 0.62, 0.50, 0.40, 0.36],
    [0.54, 0.56, 0.52, 0.48, 0.42, 0.38],
    [0.48, 0.50, 0.46, 0.44, 0.40, 0.36],
    [0.44, 0.46, 0.42, 0.40, 0.38, 0.34],
  ];

  // Start with 4 corner quadrants partially seeded (2 hexes per district) so players immediately see the glowing borders
  const initDistrict = [
    [1, 1, 0, 0, 2, 2],
    [1, 0, 0, 0, 0, 2],
    [0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0],
    [3, 0, 0, 0, 0, 4],
    [3, 3, 0, 0, 4, 4],
  ];

  const hexes: ScenarioDef['hexes'] = [];
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const { q, r } = oddRToAxial(col, row);
      const isCenter = row >= 1 && row <= 3 && col >= 1 && col <= 3;
      const isEdge = row === 0 || row === 5 || col === 0 || col === 5;
      hexes.push({
        q,
        r,
        pop: popGrid[row][col],
        blueShare: blueGrid[row][col],
        district: initDistrict[row][col],
        region: isCenter ? 'urban' : isEdge ? 'rural' : 'suburb',
      });
    }
  }

  return {
    id: 'heartland',
    name: 'Heartland Apportionment',
    subtitle: 'Equal-Population Challenge',
    badge: '4 Districts · 400k',
    briefing:
      'Divide Heartland into 4 contiguous, compact districts within ±5% of ideal population (100k) and ≤12% efficiency gap.',
    numDistricts: 4,
    popTolerance: 0.05,
    minCompactness: 64,
    maxEfficiencyGap: 0.12,
    hexes,
    waves: [
      {
        triggerAtSec: 36,
        title: 'Census Update: River Suburbs Expand',
        description: 'Three suburban precincts grew rapidly (+5k each). Rebalance affected districts within ±5%.',
        changes: [
          { ...oddRToAxial(2, 3), popDelta: 5, blueDelta: 0.06 },
          { ...oddRToAxial(3, 3), popDelta: 5, blueDelta: 0.05 },
          { ...oddRToAxial(4, 2), popDelta: 4, blueDelta: 0.07 },
        ],
      },
    ],
  };
}

function buildMetroScenario(): ScenarioDef {
  // 7x5 = 35 hexes, 5 districts, total pop = 500k -> ideal 100k (+/- 5%)
  // Urban Blue core in center, Purple ring, Coral outer ring (~52% Blue overall).
  // Pre-drawn with a classic PACK & CRACK gerrymander (D1 packs Blue core; D2-D5 crack remaining Blue -> 4-1 Coral!).
  const popGrid = [
    [12, 13, 14, 14, 13, 13, 12],
    [13, 15, 16, 17, 15, 14, 13],
    [13, 16, 19, 20, 16, 14, 13],
    [13, 15, 16, 16, 15, 14, 12],
    [12, 13, 14, 14, 13, 13, 12],
  ];
  // Sum check: r0=91, r1=103, r2=111, r3=101, r4=91 -> 497 -> add +3 across core
  popGrid[2][2] = 20;
  popGrid[2][3] = 21;
  popGrid[1][3] = 18; // total = 500k

  const blueGrid = [
    [0.36, 0.38, 0.44, 0.46, 0.40, 0.36, 0.32],
    [0.40, 0.58, 0.80, 0.82, 0.56, 0.40, 0.34],
    [0.44, 0.64, 0.86, 0.88, 0.62, 0.44, 0.36],
    [0.40, 0.56, 0.76, 0.74, 0.54, 0.40, 0.34],
    [0.34, 0.38, 0.46, 0.46, 0.38, 0.36, 0.32],
  ];

  // Classic gerrymander start:
  // D1 packs 6 heavy Blue urban core hexes (17+18+20+21+16+16 = 108k -> slightly packed)
  // D2 snakes across the top & right to crack Blue suburbs into Coral territory!
  const gerrymanderGrid = [
    [2, 2, 2, 2, 2, 3, 3],
    [2, 5, 1, 1, 3, 3, 3],
    [5, 5, 1, 1, 3, 3, 4],
    [5, 5, 1, 1, 4, 4, 4],
    [5, 5, 4, 4, 4, 4, 4],
  ];

  const hexes: ScenarioDef['hexes'] = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const { q, r } = oddRToAxial(col, row);
      const isUrban = row >= 1 && row <= 3 && col >= 2 && col <= 3;
      const isRural = row === 0 || row === 4 || col === 0 || col === 6;
      hexes.push({
        q,
        r,
        pop: popGrid[row][col],
        blueShare: blueGrid[row][col],
        district: gerrymanderGrid[row][col],
        region: isUrban ? 'urban' : isRural ? 'rural' : 'suburb',
      });
    }
  }

  return {
    id: 'metro',
    name: 'Metro Basin Gerrymander',
    subtitle: 'Crack & Pack Discovery',
    badge: '5 Districts · 500k',
    briefing:
      'This map packs Blue into D1 and cracks the rest so Coral wins 4–1 despite losing the popular vote! Redraw compact, fair borders (≤10% gap).',
    numDistricts: 5,
    popTolerance: 0.05,
    minCompactness: 65,
    maxEfficiencyGap: 0.10,
    hexes,
    waves: [
      {
        triggerAtSec: 45,
        title: 'Metro Transit Boom',
        description: 'Light rail stations boosted inner-ring density (+5k each). Keep districts balanced!',
        changes: [
          { ...oddRToAxial(1, 2), popDelta: 5, blueDelta: 0.08 },
          { ...oddRToAxial(4, 2), popDelta: 5, blueDelta: 0.08 },
        ],
      },
    ],
  };
}

function buildSunbeltScenario(): ScenarioDef {
  // 7x5 = 35 hexes, 5 districts, starts at 475k (ideal 95k) and grows rapidly via 3 Suburban Boom waves!
  const popGrid = [
    [13, 14, 14, 13, 13, 14, 13],
    [14, 15, 14, 13, 14, 14, 13],
    [14, 15, 14, 13, 14, 14, 13],
    [13, 14, 13, 13, 13, 14, 13],
    [13, 13, 13, 13, 13, 13, 13],
  ];

  const blueGrid = [
    [0.62, 0.58, 0.52, 0.48, 0.44, 0.40, 0.36],
    [0.64, 0.60, 0.54, 0.50, 0.46, 0.42, 0.38],
    [0.60, 0.56, 0.52, 0.48, 0.46, 0.42, 0.38],
    [0.54, 0.52, 0.48, 0.46, 0.44, 0.40, 0.36],
    [0.48, 0.46, 0.44, 0.42, 0.40, 0.38, 0.36],
  ];

  // Clean vertical/compact starter partition that gets disrupted by suburban growth waves
  const startGrid = [
    [1, 1, 2, 2, 3, 4, 4],
    [1, 1, 2, 2, 3, 4, 4],
    [1, 1, 2, 3, 3, 4, 4],
    [1, 5, 2, 3, 3, 5, 4],
    [5, 5, 5, 5, 3, 5, 5],
  ];
  // Wait: make D5 contiguous at the bottom!
  const cleanStartGrid = [
    [1, 1, 2, 2, 3, 4, 4],
    [1, 1, 2, 2, 3, 4, 4],
    [1, 1, 2, 2, 3, 4, 4],
    [1, 5, 5, 3, 3, 3, 4],
    [5, 5, 5, 5, 5, 3, 4],
  ];

  const hexes: ScenarioDef['hexes'] = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const { q, r } = oddRToAxial(col, row);
      const isSuburb = col >= 3 && row >= 1 && row <= 3;
      hexes.push({
        q,
        r,
        pop: popGrid[row][col],
        blueShare: blueGrid[row][col],
        district: cleanStartGrid[row][col],
        region: isSuburb ? 'suburb' : col <= 1 ? 'urban' : 'rural',
      });
    }
  }

  return {
    id: 'sunbelt',
    name: 'Sunbelt Corridor',
    subtitle: 'Rapid Suburban Boom',
    badge: '5 Districts · Dynamic',
    briefing:
      'Rapid suburban population waves will surge across the eastern corridor mid-match! Redraw boundaries on the fly to restore ±5% parity and fairness.',
    numDistricts: 5,
    popTolerance: 0.05,
    minCompactness: 64,
    maxEfficiencyGap: 0.12,
    hexes,
    waves: [
      {
        triggerAtSec: 12,
        title: 'Wave 1: Tech Park Suburbs Surge',
        description: 'Eastern corridor suburbs added +22k new residents and shifted +10% Blue!',
        changes: [
          { ...oddRToAxial(5, 1), popDelta: 8, blueDelta: 0.10 },
          { ...oddRToAxial(5, 2), popDelta: 8, blueDelta: 0.11 },
          { ...oddRToAxial(4, 2), popDelta: 6, blueDelta: 0.08 },
        ],
      },
      {
        triggerAtSec: 28,
        title: 'Wave 2: Southern Beltway Boom',
        description: 'New housing tracts along the southern highway added +21k voters!',
        changes: [
          { ...oddRToAxial(2, 4), popDelta: 7, blueDelta: 0.09 },
          { ...oddRToAxial(3, 4), popDelta: 7, blueDelta: 0.07 },
          { ...oddRToAxial(4, 3), popDelta: 7, blueDelta: 0.08 },
        ],
      },
      {
        triggerAtSec: 46,
        title: 'Wave 3: Northern Exurbs Expand',
        description: 'Commuter towns in the north grew +18k. Final census redraw needed!',
        changes: [
          { ...oddRToAxial(3, 0), popDelta: 6, blueDelta: 0.06 },
          { ...oddRToAxial(4, 0), popDelta: 6, blueDelta: -0.05 },
          { ...oddRToAxial(2, 1), popDelta: 6, blueDelta: 0.07 },
        ],
      },
    ],
  };
}

export const SCENARIOS: ScenarioDef[] = [
  buildHeartlandScenario(),
  buildMetroScenario(),
  buildSunbeltScenario(),
];

export function instantiateScenarioHexes(scenario: ScenarioDef): HexCell[] {
  return scenario.hexes.map((h) => ({
    id: hexKey(h.q, h.r),
    q: h.q,
    r: h.r,
    pop: h.pop,
    basePop: h.pop,
    blueShare: h.blueShare,
    baseBlueShare: h.blueShare,
    district: h.district,
    region: h.region,
    growthPulse: 0,
    lastGrowthDelta: 0,
    straightenFlash: 0,
  }));
}

/**
 * 10 stylized civic states summing to exactly 538 Electoral Votes (270 to win).
 * Demonstrates how Winner-Take-All Electoral College math can diverge from National Popular Vote.
 */
export function createInitialECStates(): ECState[] {
  return [
    { id: 'cascadia', name: 'Cascadia', abbr: 'CSC', ev: 48, popMillions: 13.0, blueShare: 0.61, col: 0, row: 0, houseSeats: 46 },
    { id: 'prairie', name: 'Prairie', abbr: 'PRR', ev: 46, popMillions: 11.4, blueShare: 0.44, col: 1, row: 0, houseSeats: 44 },
    { id: 'rustbelt', name: 'Rustbelt', abbr: 'RST', ev: 56, popMillions: 15.8, blueShare: 0.49, col: 2, row: 0, houseSeats: 54 },
    { id: 'harbor', name: 'Harbor', abbr: 'HBR', ev: 58, popMillions: 16.4, blueShare: 0.63, col: 3, row: 0, houseSeats: 56 },
    { id: 'sierra', name: 'Sierra', abbr: 'SIA', ev: 68, popMillions: 19.5, blueShare: 0.64, col: 0, row: 1, houseSeats: 66 },
    { id: 'frontier', name: 'Frontier', abbr: 'FRT', ev: 44, popMillions: 10.2, blueShare: 0.41, col: 1, row: 1, houseSeats: 42 },
    { id: 'heartland', name: 'Heartland', abbr: 'HRT', ev: 50, popMillions: 13.8, blueShare: 0.47, col: 2, row: 1, houseSeats: 48 },
    { id: 'tidewater', name: 'Tidewater', abbr: 'TDW', ev: 54, popMillions: 15.1, blueShare: 0.51, col: 3, row: 1, houseSeats: 52 },
    { id: 'sunbelt', name: 'Sunbelt', abbr: 'SUN', ev: 62, popMillions: 17.8, blueShare: 0.48, col: 1, row: 2, houseSeats: 60 },
    { id: 'piedmont', name: 'Piedmont', abbr: 'PDM', ev: 52, popMillions: 14.5, blueShare: 0.48, col: 2, row: 2, houseSeats: 50 },
  ];
}

export const EC_PRESETS: Record<
  'split' | 'battleground' | 'proportional',
  { label: string; desc: string; shares: Record<string, number> }
> = {
  split: {
    label: 'EC / Popular Split',
    desc: 'Blue wins the National Popular Vote (51.6%) via large urban margins, yet loses Winner-Take-All Electoral College (228–310)!',
    shares: {
      cascadia: 0.62,
      prairie: 0.44,
      rustbelt: 0.49,
      harbor: 0.64,
      sierra: 0.65,
      frontier: 0.41,
      heartland: 0.47,
      tidewater: 0.52,
      sunbelt: 0.48,
      piedmont: 0.48,
    },
  },
  battleground: {
    label: 'Razor-Thin Swing',
    desc: 'Five swing states sit within 2 points — flipping a single state swings over 50 Electoral Votes!',
    shares: {
      cascadia: 0.58,
      prairie: 0.42,
      rustbelt: 0.51,
      harbor: 0.59,
      sierra: 0.60,
      frontier: 0.40,
      heartland: 0.49,
      tidewater: 0.50,
      sunbelt: 0.49,
      piedmont: 0.51,
    },
  },
  proportional: {
    label: 'Narrow Coral Edge',
    desc: 'Compare Winner-Take-All vs. Proportional EV when both parties are within 1% nationally.',
    shares: {
      cascadia: 0.56,
      prairie: 0.45,
      rustbelt: 0.48,
      harbor: 0.55,
      sierra: 0.57,
      frontier: 0.43,
      heartland: 0.46,
      tidewater: 0.49,
      sunbelt: 0.49,
      piedmont: 0.48,
    },
  },
};
