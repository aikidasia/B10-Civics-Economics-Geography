import type { GridPoint, ScenarioConfig, SectorData, TerrainType } from '../types';

const COLS = 12;
const ROWS = 8;

const ROW_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

// Terrain grid aligned precisely with assets/backgrounds/gis_region_map.png
// O = ocean, C = coast, I = inland plain, M = mountain ridge
const BASE_TERRAIN_MAP: string[] = [
  'OOOCIIMMMMII', // Row A (0)
  'OOOOCIMMMMII', // Row B (1)
  'OOOOCIMMMMII', // Row C (2)
  'OOOOOOCIIMMM', // Row D (3)
  'OOOOOOCIIMMM', // Row E (4)
  'OOOOOOOCIIMM', // Row F (5)
  'OOOOOOOOCII M'.replace(' ', ''), // Row G (6)
  'OOOOOOOOOCII', // Row H (7)
];

const CHAR_TO_TERRAIN: Record<string, TerrainType> = {
  O: 'ocean',
  C: 'coast',
  I: 'inland',
  M: 'mountain',
};

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function minDistToPolylines(col: number, row: number, lines: GridPoint[][]): number {
  let best = Infinity;
  for (const line of lines) {
    for (let i = 0; i < line.length - 1; i++) {
      const d = distToSegment(col, row, line[i].col, line[i].row, line[i + 1].col, line[i + 1].row);
      if (d < best) best = d;
    }
  }
  return best;
}

interface PopSpec {
  col: number;
  row: number;
  name: string;
  pop: number;
}

function buildSectors(
  faultLines: GridPoint[][],
  quakeIntensity: number,
  stormLandfall: GridPoint,
  surgeIntensity: number,
  popSpecs: PopSpec[]
): Omit<SectorData, 'mitigations'>[] {
  const popLookup = new Map<string, PopSpec>();
  for (const p of popSpecs) {
    popLookup.set(`${p.col},${p.row}`, p);
  }

  const sectors: Omit<SectorData, 'mitigations'>[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const ch = BASE_TERRAIN_MAP[row][col] || 'O';
      const terrain = CHAR_TO_TERRAIN[ch] || 'ocean';
      const id = `${ROW_LETTERS[row]}-${String(col + 1).padStart(2, '0')}`;
      const spec = popLookup.get(`${col},${row}`);

      let name = spec?.name ?? '';
      if (!name) {
        if (terrain === 'ocean') name = 'Offshore Basin';
        else if (terrain === 'coast') name = `Coastal Sector ${id}`;
        else if (terrain === 'mountain') name = `Ridge Sector ${id}`;
        else name = `Basin Sector ${id}`;
      }

      let seismicRisk = 0;
      let surgeRisk = 0;

      if (terrain !== 'ocean') {
        // Seismic intensity decays with distance from fault polyline
        const dFault = minDistToPolylines(col, row, faultLines);
        const rawSeismic = Math.exp(-dFault * 0.62) * quakeIntensity;
        // Soft coastal basins slightly amplify shaking
        const soilAmp = terrain === 'inland' ? 1.06 : terrain === 'coast' ? 1.04 : 0.94;
        seismicRisk = Math.max(0.08, Math.min(0.98, rawSeismic * soilAmp));

        // Storm surge hits coastline hardest, especially near storm landfall bay, and spills modestly into adjacent inland plains
        const dStorm = Math.hypot(col - stormLandfall.col, row - stormLandfall.row);
        if (terrain === 'coast') {
          surgeRisk = Math.max(0.28, Math.min(0.96, (0.98 - dStorm * 0.11) * surgeIntensity));
        } else if (terrain === 'inland') {
          // Check if adjacent to a coast cell
          let nearCoast = false;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = row + dr;
              const nc = col + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && BASE_TERRAIN_MAP[nr][nc] === 'C') {
                nearCoast = true;
              }
            }
          }
          if (nearCoast) {
            surgeRisk = Math.max(0.12, Math.min(0.68, (0.64 - dStorm * 0.09) * surgeIntensity));
          } else {
            surgeRisk = 0.04;
          }
        } else {
          surgeRisk = 0;
        }
      }

      const population = terrain === 'ocean' ? 0 : spec?.pop ?? (terrain === 'mountain' ? 2500 : 4000);

      sectors.push({
        id,
        col,
        row,
        name,
        terrain,
        population,
        seismicRisk: Number(seismicRisk.toFixed(2)),
        surgeRisk: Number(surgeRisk.toFixed(2)),
      });
    }
  }
  return sectors;
}

export const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'cascadia-bay',
    index: 0,
    title: 'Cascadia Bay',
    subtitle: 'Scenario 1 of 3 — Coastal Subduction & Cyclone',
    hazardSummary: 'M7.2 Fault Rupture + Cat-4 Cyclone',
    quakeLabel: 'M7.2 FAULT RUPTURE',
    stormLabel: 'CATEGORY-4 CYCLONE SURGE',
    budget: 100,
    cols: COLS,
    rows: ROWS,
    faultLines: [
      [
        { col: 5.1, row: -0.2 },
        { col: 6.4, row: 1.5 },
        { col: 7.7, row: 3.1 },
        { col: 8.8, row: 4.8 },
        { col: 10.2, row: 6.4 },
        { col: 11.4, row: 7.9 },
      ],
    ],
    epicenter: { col: 7.7, row: 3.1 },
    stormTrack: [
      { col: 0.4, row: 6.4 },
      { col: 2.3, row: 5.5 },
      { col: 4.2, row: 4.6 },
      { col: 6.0, row: 4.0 },
      { col: 7.8, row: 3.5 },
    ],
    mapTint: 0xffffff,
    sectors: buildSectors(
      [
        [
          { col: 5.1, row: -0.2 },
          { col: 6.4, row: 1.5 },
          { col: 7.7, row: 3.1 },
          { col: 8.8, row: 4.8 },
          { col: 10.2, row: 6.4 },
          { col: 11.4, row: 7.9 },
        ],
      ],
      0.95,
      { col: 6, row: 4 },
      0.95,
      [
        { col: 3, row: 0, name: 'Northpoint Pier', pop: 12000 },
        { col: 4, row: 1, name: 'Cape Solis', pop: 18000 },
        { col: 4, row: 2, name: 'Harborview', pop: 28000 },
        { col: 5, row: 1, name: 'Oakridge', pop: 22000 },
        { col: 5, row: 2, name: 'Midvale', pop: 32000 },
        { col: 6, row: 2, name: 'Faultline Junction', pop: 42000 },
        { col: 6, row: 3, name: 'Crescent Port', pop: 54000 },
        { col: 7, row: 3, name: 'Cascadia Metro', pop: 62000 },
        { col: 6, row: 4, name: 'Bayshore Core', pop: 48000 },
        { col: 7, row: 4, name: 'Riverbend', pop: 38000 },
        { col: 8, row: 4, name: 'Foothill Terrace', pop: 34000 },
        { col: 7, row: 5, name: 'South Spit', pop: 26000 },
        { col: 8, row: 5, name: 'Delta Plains', pop: 24000 },
        { col: 8, row: 6, name: 'Tidewater Town', pop: 19000 },
        { col: 9, row: 6, name: 'Cedar Valley', pop: 29000 },
        { col: 9, row: 7, name: 'Cape Marina', pop: 14000 },
        { col: 10, row: 6, name: 'Eastgate', pop: 16000 },
        { col: 10, row: 1, name: 'Highland Station', pop: 9000 },
        { col: 8, row: 2, name: 'Summit Pass', pop: 11000 },
      ]
    ),
  },
  {
    id: 'pacific-caldera',
    index: 1,
    title: 'Pacific Caldera',
    subtitle: 'Scenario 2 of 3 — Dual-Branch Fault & Cat-5 Typhoon',
    hazardSummary: 'M7.8 Megathrust + Cat-5 Super Typhoon',
    quakeLabel: 'M7.8 MEGATHRUST QUAKE',
    stormLabel: 'CATEGORY-5 SUPER TYPHOON',
    budget: 115,
    cols: COLS,
    rows: ROWS,
    faultLines: [
      [
        { col: 4.0, row: -0.2 },
        { col: 5.5, row: 1.8 },
        { col: 6.8, row: 3.8 },
        { col: 8.1, row: 5.6 },
        { col: 9.5, row: 7.8 },
      ],
      [
        { col: 6.8, row: 3.8 },
        { col: 8.6, row: 3.2 },
        { col: 10.6, row: 2.3 },
        { col: 11.8, row: 1.5 },
      ],
    ],
    epicenter: { col: 6.8, row: 3.8 },
    stormTrack: [
      { col: 0.3, row: 3.2 },
      { col: 2.2, row: 2.9 },
      { col: 4.1, row: 2.7 },
      { col: 5.9, row: 3.1 },
      { col: 7.7, row: 3.8 },
    ],
    mapTint: 0xe6f1ff,
    sectors: buildSectors(
      [
        [
          { col: 4.0, row: -0.2 },
          { col: 5.5, row: 1.8 },
          { col: 6.8, row: 3.8 },
          { col: 8.1, row: 5.6 },
          { col: 9.5, row: 7.8 },
        ],
        [
          { col: 6.8, row: 3.8 },
          { col: 8.6, row: 3.2 },
          { col: 10.6, row: 2.3 },
          { col: 11.8, row: 1.5 },
        ],
      ],
      1.02,
      { col: 5, row: 3 },
      1.06,
      [
        { col: 3, row: 0, name: 'Beacon Head', pop: 24000 },
        { col: 4, row: 1, name: 'Caldera Wharf', pop: 44000 },
        { col: 4, row: 2, name: 'North Bay City', pop: 58000 },
        { col: 5, row: 1, name: 'Basalt Ridge', pop: 36000 },
        { col: 5, row: 2, name: 'Westgate Core', pop: 52000 },
        { col: 6, row: 3, name: 'Port Meridian', pop: 60000 },
        { col: 7, row: 3, name: 'Central Nexus', pop: 56000 },
        { col: 8, row: 3, name: 'Ironworks', pop: 32000 },
        { col: 6, row: 4, name: 'Lagoon District', pop: 46000 },
        { col: 7, row: 4, name: 'Southbridge', pop: 39000 },
        { col: 7, row: 5, name: 'Pelican Point', pop: 34000 },
        { col: 8, row: 5, name: 'Estuary Commons', pop: 42000 },
        { col: 8, row: 6, name: 'Coral Reach', pop: 28000 },
        { col: 9, row: 6, name: 'Rift Valley', pop: 31000 },
        { col: 9, row: 7, name: 'Southern Quay', pop: 26000 },
        { col: 10, row: 2, name: 'Observatory', pop: 18000 },
        { col: 10, row: 7, name: 'Pine Bluff', pop: 15000 },
      ]
    ),
  },
  {
    id: 'twin-rift',
    index: 2,
    title: 'Twin-Rift Corridor',
    subtitle: 'Scenario 3 of 3 — Maximum Triage Resilience Test',
    hazardSummary: 'M8.0 Triple-Junction Quake + Cat-5 Surge',
    quakeLabel: 'M8.0 TRIPLE-JUNCTION QUAKE',
    stormLabel: 'CATEGORY-5 MEGA SURGE',
    budget: 120,
    cols: COLS,
    rows: ROWS,
    faultLines: [
      [
        { col: 3.4, row: -0.2 },
        { col: 4.6, row: 2.2 },
        { col: 6.4, row: 4.1 },
        { col: 8.6, row: 6.2 },
        { col: 10.6, row: 7.9 },
      ],
      [
        { col: 6.4, row: 4.1 },
        { col: 8.2, row: 2.4 },
        { col: 10.2, row: 0.4 },
      ],
    ],
    epicenter: { col: 6.4, row: 4.1 },
    stormTrack: [
      { col: 0.5, row: 7.1 },
      { col: 2.8, row: 6.1 },
      { col: 5.0, row: 5.2 },
      { col: 7.0, row: 4.8 },
      { col: 8.8, row: 4.5 },
    ],
    mapTint: 0xffeef0,
    sectors: buildSectors(
      [
        [
          { col: 3.4, row: -0.2 },
          { col: 4.6, row: 2.2 },
          { col: 6.4, row: 4.1 },
          { col: 8.6, row: 6.2 },
          { col: 10.6, row: 7.9 },
        ],
        [
          { col: 6.4, row: 4.1 },
          { col: 8.2, row: 2.4 },
          { col: 10.2, row: 0.4 },
        ],
      ],
      1.08,
      { col: 7, row: 5 },
      1.1,
      [
        { col: 3, row: 0, name: 'Breakwater North', pop: 28000 },
        { col: 4, row: 1, name: 'Seawall Terrace', pop: 38000 },
        { col: 4, row: 2, name: 'Old Harbor', pop: 49000 },
        { col: 5, row: 2, name: 'Granite Civic', pop: 42000 },
        { col: 6, row: 3, name: 'Bayfront Plaza', pop: 64000 },
        { col: 7, row: 3, name: 'Apex Metro', pop: 68000 },
        { col: 6, row: 4, name: 'Tidal Docks', pop: 58000 },
        { col: 7, row: 4, name: 'Confluence Hub', pop: 54000 },
        { col: 8, row: 4, name: 'Canyon Overlook', pop: 36000 },
        { col: 7, row: 5, name: 'Barrier Port', pop: 52000 },
        { col: 8, row: 5, name: 'Lowland Metro', pop: 48000 },
        { col: 8, row: 6, name: 'Estuary Cape', pop: 44000 },
        { col: 9, row: 6, name: 'South Valley', pop: 38000 },
        { col: 9, row: 7, name: 'Shoal Harbor', pop: 34000 },
        { col: 10, row: 7, name: 'Outpost East', pop: 22000 },
        { col: 9, row: 1, name: 'Ridge Relay', pop: 18000 },
      ]
    ),
  },
];

export function cloneScenarioSectors(scenario: ScenarioConfig): SectorData[] {
  return scenario.sectors.map((s) => ({
    ...s,
    mitigations: {
      retrofit: false,
      mangrove: false,
      siren: false,
    },
  }));
}
